import { buildCompactMessage, buildDefaultMessage } from './formatter';
import {
  FormatMessageInput,
  FormatMessageResult,
  NormalizedOptions,
  TelegramInputFile,
} from './types';
import { normalizeBinaryFile } from './media';
import { MAX_CAPTION_LENGTH, truncateHtml } from './utils';

export interface MediaFormatterOptions {
  /** Ключ, указывающий тип сообщения (text/photo/document). */
  typeKey?: string;
  /** Ключ с URL медиа (photo/document). */
  urlKey?: string;
  /** Ключ с бинарным содержимым медиа (Buffer, Uint8Array, ArrayBuffer или TelegramInputFile). */
  bufferKey?: string;
  /** Ключ с именем файла. */
  filenameKey?: string;
  /** Ключ с MIME-типом. */
  contentTypeKey?: string;
  /** Ключ с подписью. */
  captionKey?: string;
  /** Максимальная длина подписи. */
  captionMaxLength?: number;
}

const DEFAULT_TYPE_KEY = 'messageType';
const DEFAULT_URL_KEY = 'mediaUrl';
const DEFAULT_BUFFER_KEY = 'mediaBuffer';
const DEFAULT_FILENAME_KEY = 'mediaFilename';
const DEFAULT_CONTENT_TYPE_KEY = 'mediaContentType';
const DEFAULT_CAPTION_KEY = 'caption';

type BuiltInMessageBuilder = (
  input: FormatMessageInput,
  options: NormalizedOptions,
) => FormatMessageResult;

/**
 * Форматтер, который автоматически выбирает метод Telegram Bot API исходя из описания медиа в логе.
 * Ожидается схема вида: `{ messageType: 'photo' | 'document' | 'text', mediaUrl?, mediaBuffer?, caption? }`.
 *
 * @param options Настройки для кастомизации ключей и ограничений.
 * @returns Функция форматтера, совместимая с transport.formatMessage.
 */
export function createMediaFormatter(
  options: MediaFormatterOptions = {},
): (input: FormatMessageInput) => Promise<FormatMessageResult> | FormatMessageResult {
  return createVerboseFormatter(options);
}

export function createCompactFormatter(
  options: MediaFormatterOptions = {},
): (input: FormatMessageInput) => Promise<FormatMessageResult> | FormatMessageResult {
  return createStructuredFormatter(buildCompactMessage, options);
}

export function createVerboseFormatter(
  options: MediaFormatterOptions = {},
): (input: FormatMessageInput) => Promise<FormatMessageResult> | FormatMessageResult {
  return createStructuredFormatter(buildDefaultMessage, options);
}

function createStructuredFormatter(
  buildTextMessage: BuiltInMessageBuilder,
  options: MediaFormatterOptions = {},
): (input: FormatMessageInput) => Promise<FormatMessageResult> | FormatMessageResult {
  const typeKey = options.typeKey ?? DEFAULT_TYPE_KEY;
  const urlKey = options.urlKey ?? DEFAULT_URL_KEY;
  const bufferKey = options.bufferKey ?? DEFAULT_BUFFER_KEY;
  const filenameKey = options.filenameKey ?? DEFAULT_FILENAME_KEY;
  const contentTypeKey = options.contentTypeKey ?? DEFAULT_CONTENT_TYPE_KEY;
  const captionKey = options.captionKey ?? DEFAULT_CAPTION_KEY;
  const limit = options.captionMaxLength ?? MAX_CAPTION_LENGTH;
  if (!Number.isSafeInteger(limit) || limit < 0)
    throw new Error('captionMaxLength должен быть неотрицательным целым числом');
  const captionLimit = Math.min(limit, MAX_CAPTION_LENGTH);

  return (input) => {
    const record = input.log as Record<string, unknown>;

    const messageType = readString(record[typeKey])?.toLowerCase();
    if (messageType !== 'photo' && messageType !== 'document') {
      return buildTextMessage(input, input.options);
    }

    const mediaUrl = readString(record[urlKey]);
    const mediaBuffer = record[bufferKey];
    const filenameFromLog = readString(record[filenameKey]);
    const contentTypeFromLog = readString(record[contentTypeKey]);
    const photo = messageType === 'photo';
    const media = resolveMediaInput(
      mediaUrl,
      mediaBuffer,
      filenameFromLog ?? (photo ? 'photo.jpg' : 'document.bin'),
      contentTypeFromLog ?? (photo ? 'image/jpeg' : 'application/octet-stream'),
    );
    let source = readString(record[captionKey]);
    if (!media || !source) {
      const log = { ...input.log };
      delete log[bufferKey];
      delete log[urlKey];
      const base = buildTextMessage({ ...input, log }, input.options);
      if (!media) return base;
      source = base.text;
    }
    const caption = truncateCaption(source, captionLimit);
    return {
      text: caption,
      method: photo ? 'sendPhoto' : 'sendDocument',
      extra: { [messageType]: media, caption },
    };
  };
}

/**
 * Приводит медиа-поля к допустимому виду (URL или TelegramInputFile).
 *
 * @param url Строковое значение mediaUrl.
 * @param binary Сырые бинарные данные или объект TelegramInputFile.
 * @param filename Имя файла по умолчанию.
 * @param contentType MIME-тип по умолчанию.
 * @returns Строка или TelegramInputFile либо undefined, если медиа отсутствует.
 */
function resolveMediaInput(
  url: string | undefined,
  binary: unknown,
  filename: string,
  contentType: string,
): string | TelegramInputFile | undefined {
  if (url) {
    return url;
  }

  return normalizeBinaryFile(binary, filename, contentType);
}

/**
 * Возвращает строку без ведущих/замыкающих пробелов или undefined.
 *
 * @param value Проверяемое значение.
 */
function readString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return undefined;
}

/**
 * Усекание подписи с учётом лимита Telegram.
 *
 * @param text Подпись, полученная от пользователя.
 * @param limit Максимально допустимая длина.
 * @returns Усечённая подпись.
 */
function truncateCaption(text: string, limit: number): string {
  if (text.length <= limit) {
    return text;
  }
  const { text: truncated } = truncateHtml(text, limit);
  return truncated;
}
