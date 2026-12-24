import { normalizeBinaryFile } from './media';
import { StringDecoder } from 'node:string_decoder';
import { Writable } from 'node:stream';
import { inspect } from 'node:util';
import { buildMessage, resolveMessageParseMode } from './formatter';
import { RateLimiter, TaskQueue } from './rate-limiter';
import { createTextMessageDedupKey, TextMessageDeduper } from './text-message-deduper';
import { normalizeOptions, splitHtml, splitText } from './utils';
import {
  FormatMessageInput,
  FormatMessageResult,
  PinoLog,
  TelegramBasePayload,
  TelegramChatTarget,
  TelegramDocumentPayload,
  TelegramMessagePayload,
  TelegramMethod,
  TelegramPhotoPayload,
  TelegramRequest,
  TelegramSendPayload,
  TelegramInputFile,
  TelegramQueueOverflowStrategy,
  TelegramTransportOptions,
} from './types';
import { TelegramClient, TelegramDeliveryError } from './telegram-client';
import { ProxyConfigurationError, redactTelegramDiagnostic } from './telegram-http';

export type {
  TelegramTransportOptions,
  FormatMessageInput,
  FormatMessageResult,
  TelegramMessagePayload,
  TelegramRequest,
  TelegramSendPayload,
  TelegramPhotoPayload,
  TelegramDocumentPayload,
  TelegramInputFile,
  TelegramBasePayload,
  TelegramMethod,
  TelegramQueueOverflowStrategy,
};
export { TelegramDeliveryError } from './telegram-client';
export { createMediaFormatter } from './presets';
export {
  createNestLoggerOptions,
  createFastifyLoggerOptions,
  createLambdaLoggerOptions,
} from './adapters';
export type { NestLoggerOptions, NestLoggerOverrides, FastifyLoggerOptions } from './adapters';

interface FlushCallback {
  (error?: Error): void;
}

interface FlushableTransportStream extends Writable {
  flush: (callback?: FlushCallback) => void;
}

const TRANSPORT_HIGH_WATER_MARK = 1;

/**
 * Создаёт потоковый транспорт для Pino и настраивает внутренние зависимости.
 * Транспорт нормализует конфигурацию, инициализирует очередь и ограничитель частоты
 * и пересылает каждое сообщение во все целевые чаты Telegram.
 *
 * @param options Пользовательские настройки транспорта для Telegram Bot API.
 * @returns Поток транспорта pino; при критических ошибках конфигурации возвращается поток-заглушка.
 */
export default function telegramTransport(options: TelegramTransportOptions) {
  let normalized: ReturnType<typeof normalizeOptions>;

  try {
    normalized = normalizeOptions(options);
  } catch (error) {
    if (!shouldFailOnInitError(options) && isConfigurationInitError(error)) {
      console.warn(`[pino-telegram] transport disabled: ${error.message}`);
      return createNoopStream();
    }
    throw error;
  }

  const client = new TelegramClient(normalized);
  const rateLimiter = new RateLimiter();
  const deduper = new TextMessageDeduper({
    windowMs: normalized.dedupWindowMs,
    maxEntries: normalized.dedupMaxEntries,
  });
  const queue = new TaskQueue({
    maxSize: normalized.maxQueueSize,
    overflowStrategy: normalized.overflowStrategy,
  });

  const decoder = new StringDecoder('utf8');
  let pendingText = '';
  let activeWrites = 0;

  const stream = new Writable({
    highWaterMark: TRANSPORT_HIGH_WATER_MARK,
    destroy(error, callback) {
      // При end() очередь уже обработана в final; при destroy() отменяем ожидания и запрос.
      client.close();
      callback(error);
    },
    write(chunk, _encoding, callback) {
      activeWrites += 1;
      void consumeChunk(chunk, false)
        .then(() => {
          activeWrites -= 1;
          callback();
        })
        .catch((error) => {
          activeWrites -= 1;
          handleError(error);
          callback();
        });
    },
    final(callback) {
      activeWrites += 1;
      void consumeChunk(Buffer.alloc(0), true)
        .then(() => queue.onIdle())
        .then(() => {
          activeWrites -= 1;
          callback();
        })
        .catch((error) => {
          activeWrites -= 1;
          handleError(error);
          callback();
        });
    },
  }) as FlushableTransportStream;

  stream.flush = (callback?: FlushCallback) => {
    void waitForTransportIdle()
      .then(() => {
        if (callback) {
          process.nextTick(callback);
        }
      })
      .catch((error) => {
        if (callback) {
          process.nextTick(callback, error as Error);
        }
      });
  };

  return stream;

  async function consumeChunk(chunk: string | Buffer, flushRemainder: boolean): Promise<void> {
    pendingText += typeof chunk === 'string' ? chunk : decoder.write(chunk);

    if (flushRemainder) {
      pendingText += decoder.end();
    }

    const lines = extractLines(flushRemainder);

    const pendingLineTasks: Promise<void>[] = [];
    for (const line of lines) {
      pendingLineTasks.push(processLine(line));
    }

    if (pendingLineTasks.length > 0) {
      await Promise.all(pendingLineTasks);
    }
  }

  function extractLines(flushRemainder: boolean): string[] {
    const lines: string[] = [];
    let newlineIndex = pendingText.indexOf('\n');

    while (newlineIndex >= 0) {
      lines.push(trimTrailingCarriageReturn(pendingText.slice(0, newlineIndex)));
      pendingText = pendingText.slice(newlineIndex + 1);
      newlineIndex = pendingText.indexOf('\n');
    }

    if (flushRemainder && pendingText.length > 0) {
      lines.push(trimTrailingCarriageReturn(pendingText));
      pendingText = '';
    }

    return lines;
  }

  async function processLine(line: string): Promise<void> {
    if (line.length === 0) {
      return;
    }

    const log = parseLog(line);
    if (!log) {
      return;
    }
    if (!shouldProcessLog(log)) {
      return;
    }

    const queuedTask = queue.push(async () => {
      await processLog(log);
    });

    await queuedTask.done.catch((error) => handleError(error));
  }

  async function waitForTransportIdle(): Promise<void> {
    while (activeWrites > 0 || stream.writableLength > 0 || stream.writableNeedDrain) {
      await waitForNextTurn();
    }

    await queue.onIdle();

    if (activeWrites > 0 || stream.writableLength > 0 || stream.writableNeedDrain) {
      await waitForTransportIdle();
    }
  }

  /**
   * Формирует Telegram-запрос из записи Pino и отправляет его всем настроенным чатам.
   *
   * @param log Структурированная запись журнала, полученная от pino.
   */
  async function processLog(log: PinoLog): Promise<void> {
    for (const target of normalized.targets) {
      if (client.signal.aborted) return;
      if (!shouldSendToTarget(log, target)) {
        continue;
      }

      let requests: TelegramRequest[];
      let dedupKey: string | undefined;
      try {
        const message = await buildMessage({ log, target, options: normalized }, normalized);
        if (client.signal.aborted) return;
        requests = buildRequests(target, message);
        if (normalized.dedupWindowMs > 0)
          dedupKey = createTextMessageDedupKey(log, target, requests);
      } catch (error) {
        if (client.signal.aborted) return;
        handleError(error);
        continue;
      }

      if (deduper.shouldSuppress(dedupKey)) {
        continue;
      }

      let deliveredAllRequests = true;
      for (const request of requests) {
        try {
          await rateLimiter.wait(
            getTargetKey(target.chatId),
            normalized.minDelayBetweenMessages,
            client.signal,
          );
          await client.send(request);
        } catch (error) {
          if (client.signal.aborted) return;
          handleError(error, request);
          deliveredAllRequests = false;
          break;
        }
      }

      if (deliveredAllRequests) {
        deduper.remember(dedupKey);
      }
    }
  }
  function shouldProcessLog(log: PinoLog): boolean {
    if (normalized.minLevel === Infinity) return false;
    if (!Number.isFinite(log.level)) {
      return true;
    }
    return log.level >= normalized.minLevel;
  }

  function shouldSendToTarget(log: PinoLog, target: TelegramChatTarget): boolean {
    if (target.minLevel === Infinity) return false;
    if (!Number.isFinite(log.level)) {
      return true;
    }

    if (typeof target.minLevel !== 'number') {
      return true;
    }

    return log.level >= target.minLevel;
  }

  /**
   * Централизованно обрабатывает ошибки доставки сообщений в Telegram.
   * Сначала проксирует ошибку в пользовательский обработчик, а затем логирует её в stderr при его отсутствии.
   *
   * @param error Первоначальная ошибка доставки или обработки лога.
   * @param request Исходный Telegram-запрос, если он уже был сформирован.
   */
  function handleError(error: unknown, request?: TelegramRequest) {
    if (normalized.onDeliveryError) {
      try {
        const result = normalized.onDeliveryError(error, request?.payload, request?.method);
        void Promise.resolve(result).catch(reportObserverError);
      } catch {
        reportObserverError();
      }
      return;
    }

    if (error instanceof TelegramDeliveryError) {
      const details = redactTelegramDiagnostic(
        inspect(error.response),
        normalized.botToken,
        normalized.proxyUrl,
      );
      console.error('[pino-telegram] Ошибка доставки:', error.message, details);
    } else {
      console.error('[pino-telegram] Необработанная ошибка доставки:', error);
    }
  }

  /**
   * Преобразует форматированное сообщение в конкретный Telegram-запрос.
   *
   * @param target Описание чата и темы, куда следует отправить сообщение.
   * @param message Результат работы форматтера, содержащий текст и дополнительные поля.
   * @returns Готовый Telegram-запрос с выбранным методом и полезной нагрузкой.
   */
  function buildRequests(
    target: TelegramChatTarget,
    message: FormatMessageResult,
  ): TelegramRequest[] {
    const method: TelegramMethod = message.method ?? 'sendMessage';
    const base = createBasePayload(target);
    const extra = { ...(message.extra ?? {}) } as Record<string, unknown>;

    switch (method) {
      case 'sendMessage': {
        const parseMode = resolveMessageParseMode(extra, normalized.parseMode);
        const textParts =
          normalized.splitLongMessages && message.text.length > normalized.maxMessageLength
            ? splitMessageText(message.text, normalized.maxMessageLength, parseMode)
            : [message.text];

        return textParts.map((part) => {
          const payload: TelegramMessagePayload = {
            ...base,
            text: part,
            disable_web_page_preview: normalized.disableWebPagePreview,
          };
          Object.assign(payload, extra);
          payload.text = part;
          return { method, payload };
        });
      }
      case 'sendPhoto': {
        const media = normalizeMediaValue(extra.photo, 'photo');
        if (!media) {
          throw new Error('Форматтер должен вернуть поле photo для метода sendPhoto.');
        }
        const caption = typeof extra.caption === 'string' ? extra.caption : message.text;
        delete extra.photo;
        delete extra.caption;
        const payload: TelegramPhotoPayload = {
          ...base,
          photo: media,
          caption,
        };
        Object.assign(payload, extra);
        return [{ method, payload }];
      }
      case 'sendDocument': {
        const media = normalizeMediaValue(extra.document, 'document');
        if (!media) {
          throw new Error('Форматтер должен вернуть поле document для метода sendDocument.');
        }
        const caption = typeof extra.caption === 'string' ? extra.caption : message.text;
        delete extra.document;
        delete extra.caption;
        const payload: TelegramDocumentPayload = {
          ...base,
          document: media,
          caption,
        };
        Object.assign(payload, extra);
        return [{ method, payload }];
      }
      default:
        throw new Error(`Неизвестный метод Telegram: ${String(method)}`);
    }
  }

  /**
   * Формирует базовые поля запроса с учётом настроек транспорта.
   *
   * @param target Целевой чат и опциональная тема из настроек.
   * @returns Базовая полезная нагрузка Telegram без медиа-специфичных полей.
   */
  function createBasePayload(target: TelegramChatTarget): TelegramBasePayload {
    const base: TelegramBasePayload = {
      chat_id: target.chatId,
      parse_mode: normalized.parseMode,
      disable_notification: normalized.disableNotification,
    };
    if (typeof target.threadId === 'number') {
      base.message_thread_id = target.threadId;
    }
    return base;
  }

  function splitMessageText(
    text: string,
    maxLength: number,
    parseMode: TelegramBasePayload['parse_mode'],
  ): string[] {
    if (parseMode === 'HTML') {
      return splitHtml(text, maxLength);
    }
    return splitText(text, maxLength);
  }
}

function reportObserverError(): void {
  console.error('[pino-telegram] Ошибка обработчика onDeliveryError');
}

function shouldFailOnInitError(options: TelegramTransportOptions): boolean {
  return options.failOnInitError === true;
}

function isConfigurationInitError(error: unknown): error is Error {
  const code = (error as { code?: string } | undefined)?.code;
  return (
    error instanceof Error &&
    (error instanceof ProxyConfigurationError ||
      code === 'MISSING_BOT_TOKEN' ||
      code === 'NO_CHAT_TARGET' ||
      error.message.includes('botToken') ||
      error.message.includes('целевого чата') ||
      error.message.includes('Не найдено'))
  );
}

/**
 * Приводит медиаполя форматтера к форме, совместимой с Telegram API.
 * Строки интерпретируются как готовые file_id или URL, бинарные данные превращаются в TelegramInputFile.
 *
 * @param value Исходное значение из форматтера.
 * @param field Тип медиаполя, определяющий значения по умолчанию.
 * @returns Значение, подходящее для вставки в запрос Telegram, либо undefined.
 */
function normalizeMediaValue(
  value: unknown,
  field: 'photo' | 'document',
): string | TelegramInputFile | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return normalizeBinaryFile(value, defaultFilename(field), defaultContentType(field));
}

/**
 * Возвращает имя файла по умолчанию для загрузки медиа.
 *
 * @param field Тип медиаполя (photo или document).
 */
function defaultFilename(field: 'photo' | 'document'): string {
  return field === 'photo' ? 'photo.jpg' : 'document.bin';
}

/**
 * Возвращает content-type по умолчанию для выбранного типа медиа.
 *
 * @param field Тип медиаполя (photo или document).
 */
function defaultContentType(field: 'photo' | 'document'): string {
  return field === 'photo' ? 'image/jpeg' : 'application/octet-stream';
}

/**
 * Создаёт поток-заглушку, который игнорирует все входящие сообщения Pino.
 * Используется, когда транспорт невозможно инициализировать из-за ошибок конфигурации.
 *
 * @returns Поток, совместимый с pino, который не выполняет никаких действий.
 */
function createNoopStream() {
  const stream = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  }) as FlushableTransportStream;

  stream.flush = (callback?: FlushCallback) => {
    if (callback) {
      process.nextTick(callback);
    }
  };

  return stream;
}

/**
 * Преобразует произвольный chunk из pino в объект лога.
 *
 * @param chunk Входящее значение из потока pino.
 * @returns Распарсенный лог или null, если данные нельзя распознать.
 */
function parseLog(chunk: string): PinoLog | null {
  try {
    const value: unknown = JSON.parse(chunk);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    return value as PinoLog;
  } catch {
    console.error('[pino-telegram] Невозможно распарсить строку лога');
    return null;
  }
}

/**
 * Преобразует идентификатор чата в строковый ключ для rate limiter.
 *
 * @param chatId Идентификатор Telegram-чата.
 * @returns Строковый ключ для карты задержек.
 */
function getTargetKey(chatId: TelegramMessagePayload['chat_id']): string {
  return String(chatId);
}

function trimTrailingCarriageReturn(line: string): string {
  return line.endsWith('\r') ? line.slice(0, -1) : line;
}

function waitForNextTurn(): Promise<void> {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}
