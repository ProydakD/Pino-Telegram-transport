import { buildTelegramUrl, createRequestTimeout, readCaptionRange, waitForDelay } from './utils';
import { ProxyConnectError } from './http-connect';
import {
  FetchUnavailableError,
  needsFetchSignalCleanup,
  ProxyRequestError,
  redactTelegramDiagnostic,
  requestTelegram,
} from './telegram-http';
import { TelegramProxyAgent } from './telegram-proxy-agent';
import { SocksAuthenticationError, SocksConnectError } from './socks5';
import {
  NormalizedDeliveryOptions,
  TelegramInputFile,
  TelegramRequest,
  TelegramSendPayload,
} from './types';

// Ошибки проверки имени или цепочки сертификата, а не обрывы TLS-соединения.
const TLS_VERIFICATION_CODES = new Set([
  'CERT_HAS_EXPIRED',
  'CERT_KEY_TOO_WEAK',
  'CERT_SIGNATURE_ALGORITHM_TOO_WEAK',
  'CERT_NOT_YET_VALID',
  'CERT_REJECTED',
  'CERT_REVOKED',
  'CERT_SIGNATURE_FAILURE',
  'CERT_UNTRUSTED',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'HOSTNAME_MISMATCH',
  'INVALID_CA',
  'INVALID_PURPOSE',
  'PATH_LENGTH_EXCEEDED',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_GET_ISSUER_CERT',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
]);

interface SerializedBuffer {
  type: 'Buffer';
  data: number[];
}

/** FormData заменяет одиночные CR и LF на CRLF. Смещения Telegram считаются в UTF-16. */
function normalizeMultipartCaption(payload: TelegramSendPayload) {
  if (
    !('caption_entities' in payload) ||
    !Array.isArray(payload.caption_entities) ||
    !('caption' in payload) ||
    !payload.caption ||
    !/[\r\n]/.test(payload.caption)
  ) {
    return payload;
  }

  const text = payload.caption;
  const positions = [0];
  let caption = '';
  for (let i = 0; i < text.length; i++) {
    const singleBreak =
      (text[i] === '\n' && text[i - 1] !== '\r') || (text[i] === '\r' && text[i + 1] !== '\n');
    caption += singleBreak ? '\r\n' : text[i];
    positions.push(caption.length);
  }

  if (caption === text) return payload;
  const entities = payload.caption_entities.map((item: unknown, index: number) => {
    const entity = readCaptionRange(item, index);
    if (!entity) return item;
    const end = entity.offset + entity.length;
    if (end > text.length) return entity;
    const offset = positions[entity.offset];
    return { ...entity, offset, length: positions[end] - offset };
  });
  return { ...payload, caption, caption_entities: entities };
}

export interface TelegramErrorResponse {
  ok: boolean;
  description?: string;
  error_code?: number;
  parameters?: Record<string, unknown>;
}

/**
 * Исключение, сигнализирующее о неудачной доставке сообщения в Telegram Bot API.
 *
 * @param message Подробное описание ошибки.
 * @param response Ответ Telegram API, если он доступен.
 * @param status HTTP-статус ответа Telegram API.
 * @param cause Исходная ошибка сети или парсинга.
 */
export class TelegramDeliveryError extends Error {
  constructor(
    message: string,
    readonly response?: TelegramErrorResponse,
    readonly status?: number,
    readonly cause?: unknown,
    readonly isTimeout = false,
  ) {
    super(message);
    this.name = 'TelegramDeliveryError';
    this.cause = cause;
  }
}

/**
 * Клиент, который отправляет запросы в Telegram Bot API или делегирует работу пользовательскому send.
 * Отвечает за подготовку multipart-запросов, повторные попытки и нормализацию бинарных полей.
 */
export class TelegramClient {
  private readonly proxyAgent?: TelegramProxyAgent;
  // TS-private не требует ES2015 target от потребителя публичных деклараций.
  private readonly lifetime = new AbortController();
  readonly signal = this.lifetime.signal;

  constructor(private readonly options: NormalizedDeliveryOptions) {
    if (options.proxyUrl) this.proxyAgent = new TelegramProxyAgent(options.proxyUrl);
  }

  close(): void {
    this.lifetime.abort(new Error('Транспорт Telegram закрыт'));
    this.proxyAgent?.destroy();
  }

  /**
   * Отправляет запрос в Telegram, выполняя повторные попытки при временных ошибках.
   *
   * @param request Готовый Telegram-запрос, сформированный транспортом.
   */
  async send(request: TelegramRequest): Promise<void> {
    await this.executeWithRetry(async (afterProxyAddress) => {
      if (this.options.send) {
        await this.options.send(request.payload, request.method);
        return;
      }

      const url = buildTelegramUrl(this.options.botToken, request.method);
      const timeout = createRequestTimeout(this.options.requestTimeoutMs, this.signal);

      try {
        const { body, headers } = this.prepareRequestBody(request);
        const response = await requestTelegram(
          url,
          {
            method: 'POST',
            headers,
            body,
            signal: timeout.signal,
            deadline: timeout.deadline,
            afterProxyAddress,
          },
          this.proxyAgent,
        );

        const data = (await response.json().catch(() => {
          // Фрагмент тела может быть чувствительным; для журнала и решения о повторе нужен только статус.
          throw new TelegramDeliveryError(
            `Не удалось прочитать ответ Telegram (${request.method}, HTTP ${response.status})`,
            undefined,
            response.status,
          );
        })) as TelegramErrorResponse;

        if (!response.ok || !data?.ok) {
          const description = data?.description ?? response.statusText ?? 'Unknown error';
          throw new TelegramDeliveryError(
            'Ошибка Telegram API (' +
              request.method +
              '): ' +
              redactTelegramDiagnostic(
                String(description),
                this.options.botToken,
                this.options.proxyUrl,
              ),
            data,
            response.status,
          );
        }
      } catch (error) {
        if (timeout.didTimeout()) {
          throw new TelegramDeliveryError(
            `Таймаут запроса к Telegram (${request.method}) после ${this.options.requestTimeoutMs} мс`,
            undefined,
            error instanceof TelegramDeliveryError || error instanceof ProxyConnectError
              ? error.status
              : undefined,
            error,
            true,
          );
        }
        if (error instanceof TelegramDeliveryError) {
          throw error;
        }
        if (error instanceof ProxyConnectError) {
          throw new TelegramDeliveryError(error.message, undefined, error.status, error);
        }

        const reason = (error as Error)?.message ?? 'неизвестная ошибка';
        throw new TelegramDeliveryError(
          'Ошибка сети Telegram (' +
            request.method +
            '): ' +
            redactTelegramDiagnostic(reason, this.options.botToken, this.options.proxyUrl),
          undefined,
          undefined,
          error,
        );
      } finally {
        timeout.dispose(!this.proxyAgent && needsFetchSignalCleanup);
      }
    });
  }

  /**
   * Подготавливает тело HTTP-запроса: JSON или multipart/form-data при наличии бинарных данных.
   *
   * @param request Telegram-запрос с полезной нагрузкой.
   * @returns Тело запроса и дополнительные заголовки.
   */
  private prepareRequestBody(request: TelegramRequest): {
    body: string | FormData;
    headers?: Record<string, string>;
  } {
    if (this.containsBinary(request.payload)) {
      return { body: this.buildMultipartBody(request.payload) };
    }

    return {
      body: JSON.stringify(request.payload),
      headers: {
        'content-type': 'application/json',
      },
    };
  }

  /**
   * Формирует multipart/form-data для передачи файлов в Telegram.
   *
   * @param payload Полезная нагрузка метода Telegram.
   * @returns Экземпляр FormData с сериализованными полями.
   */
  private buildMultipartBody(payload: TelegramSendPayload): FormData {
    const form = new FormData();

    for (const [key, value] of Object.entries(normalizeMultipartCaption(payload))) {
      if (value === undefined) {
        continue;
      }

      if (this.isBinaryField(key, value)) {
        const file = this.normalizeInputFile(value, key === 'photo' ? 'photo' : 'document');
        const filename = file.filename ?? this.defaultFilename(key as 'photo' | 'document');
        const contentType =
          file.contentType ?? this.defaultContentType(key as 'photo' | 'document');
        const binary = this.toUint8Array(file.data);
        const arrayBuffer = this.toArrayBuffer(binary);
        const blob = new Blob([arrayBuffer], { type: contentType });
        form.append(key, blob, filename);
      } else {
        form.append(key, this.serializeFormValue(value));
      }
    }

    return form;
  }

  /**
   * Сериализует произвольное значение в строку для multipart-поля.
   *
   * @param value Значение, полученное из полезной нагрузки.
   * @returns Строковое представление значения.
   */
  private serializeFormValue(value: unknown): string {
    if (typeof value === 'string') {
      return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    return JSON.stringify(value);
  }

  /**
   * Проверяет, содержит ли полезная нагрузка бинарные данные.
   *
   * @param payload Полезная нагрузка Telegram.
   * @returns True, если payload включает поля photo/document с бинарным содержимым.
   */
  private containsBinary(payload: TelegramSendPayload): boolean {
    if ('photo' in payload && this.isInputFileValue(payload.photo)) {
      return true;
    }
    if (
      'document' in payload &&
      this.isInputFileValue((payload as typeof payload & { document?: unknown }).document)
    ) {
      return true;
    }
    return false;
  }

  /**
   * Определяет, относится ли поле полезной нагрузки к бинарным и содержит ли оно файл.
   *
   * @param field Имя поля Telegram.
   * @param value Значение поля.
   */
  private isBinaryField(field: string, value: unknown): boolean {
    if (field === 'photo' || field === 'document') {
      return this.isInputFileValue(value);
    }
    return false;
  }

  /**
   * Проверяет, содержит ли значение бинарные данные для отправки как InputFile.
   *
   * @param value Проверяемое значение.
   * @returns True, если значение представляет Buffer, Uint8Array, ArrayBuffer или сериализованный Buffer.
   */
  private isInputFileValue(value: unknown): boolean {
    if (value === undefined || value === null) {
      return false;
    }
    if (typeof value === 'string') {
      return false;
    }
    if (this.isTelegramInputFile(value)) {
      return true;
    }
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) {
      return true;
    }
    if (value instanceof Uint8Array || value instanceof ArrayBuffer) {
      return true;
    }
    return this.isSerializedBuffer(value);
  }

  /**
   * Приводит значение поля photo/document к объекту TelegramInputFile.
   *
   * @param value Исходное значение.
   * @param field Имя поля (photo или document) для сообщений об ошибках.
   * @returns Приведённый TelegramInputFile.
   */
  private normalizeInputFile(value: unknown, field: 'photo' | 'document'): TelegramInputFile {
    if (this.isTelegramInputFile(value)) {
      return {
        data: this.toUint8Array(value.data),
        filename: value.filename,
        contentType: value.contentType,
      };
    }
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) {
      return {
        data: this.toUint8Array(value),
      };
    }
    if (value instanceof Uint8Array || value instanceof ArrayBuffer) {
      return {
        data: this.toUint8Array(value),
      };
    }
    if (this.isSerializedBuffer(value)) {
      return {
        data: this.toUint8Array(value),
      };
    }
    throw new Error(`Значение поля ${field} должно быть URL или двоичным содержимым.`);
  }

  /**
   * Проверяет, соответствует ли значение объекту TelegramInputFile.
   *
   * @param value Проверяемое значение.
   */
  private isTelegramInputFile(value: unknown): value is TelegramInputFile {
    return (
      typeof value === 'object' &&
      value !== null &&
      'data' in value &&
      (value as TelegramInputFile).data !== undefined
    );
  }

  /**
   * Распознаёт сериализованный Buffer (формат JSON.stringify(Buffer.from(...))).
   *
   * @param value Проверяемое значение.
   */
  private isSerializedBuffer(value: unknown): value is SerializedBuffer {
    return (
      typeof value === 'object' &&
      value !== null &&
      (value as { type?: unknown }).type === 'Buffer' &&
      Array.isArray((value as { data?: unknown }).data)
    );
  }

  /**
   * Конвертирует Uint8Array в ArrayBuffer без лишних копий.
   *
   * @param view Входной буфер.
   * @returns ArrayBuffer с данными.
   */
  private toArrayBuffer(view: Uint8Array): ArrayBuffer {
    if (view.buffer instanceof ArrayBuffer) {
      if (view.byteOffset === 0 && view.byteLength === view.buffer.byteLength) {
        return view.buffer;
      }
      return view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
    }
    return view.slice().buffer;
  }

  /**
   * Приводит различные бинарные контейнеры к Uint8Array.
   *
   * @param data Исходные бинарные данные.
   * @returns Uint8Array с содержимым исходного значения.
   */
  private toUint8Array(data: Buffer | Uint8Array | ArrayBuffer | SerializedBuffer): Uint8Array {
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(data)) {
      return new Uint8Array(data);
    }
    if (data instanceof Uint8Array) {
      return data;
    }
    if (data instanceof ArrayBuffer) {
      return new Uint8Array(data);
    }
    if (this.isSerializedBuffer(data)) {
      return Uint8Array.from(data.data);
    }
    throw new TypeError('Unsupported binary payload');
  }

  /**
   * Возвращает имя файла по умолчанию для медиа-поля.
   *
   * @param field Тип поля (photo или document).
   * @returns Имя файла по умолчанию.
   */
  private defaultFilename(field: 'photo' | 'document'): string {
    return field === 'photo' ? 'photo.jpg' : 'document.bin';
  }

  /**
   * Возвращает content-type по умолчанию для медиа-поля.
   *
   * @param field Тип поля (photo или document).
   * @returns MIME-тип по умолчанию.
   */
  private defaultContentType(field: 'photo' | 'document'): string {
    return field === 'photo' ? 'image/jpeg' : 'application/octet-stream';
  }

  /**
   * Выполняет операцию с повторными попытками согласно настройкам транспорта.
   *
   * @param operation Асинхронная операция отправки запроса.
   */
  private async executeWithRetry(
    operation: (afterProxyAddress?: string) => Promise<void>,
  ): Promise<void> {
    const { retryAttempts, retryInitialDelay, retryBackoffFactor, retryMaxDelay } = this.options;
    let attempt = 0;
    let delay = retryInitialDelay;
    let afterProxyAddress: string | undefined;

    while (attempt < retryAttempts) {
      this.signal.throwIfAborted();
      try {
        await operation(afterProxyAddress);
        return;
      } catch (error) {
        this.signal.throwIfAborted();
        attempt += 1;
        if (!this.isRetryable(error) || attempt >= retryAttempts) {
          throw error;
        }

        const cause = error instanceof TelegramDeliveryError ? error.cause : undefined;
        const proxyFailure = cause instanceof ProxyConnectError ? cause : undefined;
        if (
          proxyFailure?.retryAfterMs !== undefined &&
          proxyFailure.retryAfterMs > this.options.proxyRetryAfterLimit
        ) {
          // Этот отказ не откладывает очередь и не сдвигает IP для следующей записи.
          throw error;
        }
        const waitTime = Math.max(
          delay,
          proxyFailure?.retryAfterMs ?? this.extractRetryAfter(error) ?? 0,
        );
        await waitForDelay(waitTime, this.signal);
        if (proxyFailure) afterProxyAddress = proxyFailure.address;
        const multiplied = delay * retryBackoffFactor;
        const nextBase = Math.max(multiplied, waitTime, retryInitialDelay);
        delay = Math.min(nextBase, retryMaxDelay);
      }
    }
  }

  /**
   * Определяет, стоит ли повторять запрос после ошибки.
   *
   * @param error Ошибка отправки.
   * @returns True, если ошибка временная или связана с rate limit.
   */
  private isRetryable(error: unknown): boolean {
    if (error instanceof TelegramDeliveryError) {
      const { cause } = error;
      // REP 2/7 окончательны; при удалённом DNS REP 8 нельзя обойти локальным lookup.
      if (
        cause instanceof FetchUnavailableError ||
        cause instanceof SocksAuthenticationError ||
        (cause instanceof SocksConnectError &&
          (cause.reply === 2 ||
            cause.reply === 7 ||
            (cause.reply === 8 && this.options.proxyUrl?.protocol === 'socks5h:'))) ||
        (cause instanceof ProxyRequestError && cause.code && TLS_VERIFICATION_CODES.has(cause.code))
      ) {
        return false;
      }
      // После заголовков решение зависит от статуса, даже если чтение тела истекло по таймауту.
      const code = this.resolveStatusCode(error);
      if (code === 429) {
        return true;
      }
      if (code !== undefined) {
        return code >= 500 && code < 600;
      }
      // Код отсутствует — вероятно, сетевая ошибка. Пробуем ещё раз.
      return true;
    }
    return false;
  }

  /**
   * Извлекает HTTP-статус из ошибки доставки.
   *
   * @param error Ошибка доставки.
   * @returns Код состояния или undefined.
   */
  private resolveStatusCode(error: TelegramDeliveryError): number | undefined {
    if (typeof error.status === 'number') {
      return error.status;
    }
    const code = error.response?.error_code;
    return typeof code === 'number' ? code : undefined;
  }

  /**
   * Извлекает значение retry_after из ответа Telegram.
   *
   * @param error Ошибка доставки.
   * @returns Задержка в миллисекундах или undefined.
   */
  private extractRetryAfter(error: unknown): number | undefined {
    if (!(error instanceof TelegramDeliveryError)) return undefined;
    const parameters = error.response?.parameters as { retry_after?: number | string } | undefined;
    const candidate = parameters?.retry_after;
    if (candidate === undefined) {
      return undefined;
    }
    const numeric = typeof candidate === 'number' ? candidate : Number(candidate);
    if (Number.isNaN(numeric) || numeric < 0) {
      return undefined;
    }
    return Math.round(numeric * 1000);
  }
}
