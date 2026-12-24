import {
  NormalizedDeliveryOptions,
  NormalizedOptions,
  NormalizedTelegramChatTarget,
  RawChatTarget,
  TelegramChatTarget,
  TelegramFormatPreset,
  TelegramQueueOverflowStrategy,
  TelegramTransportOptions,
} from './types';
import { createCompactFormatter, createMediaFormatter, createVerboseFormatter } from './presets';
import { parseProxyUrl, ProxyConfigurationError } from './telegram-http';

const TELEGRAM_BASE_URL = 'https://api.telegram.org';
const DEFAULT_CONTEXT_KEYS = ['context', 'ctx'];
export const MAX_CAPTION_LENGTH = 1024;
const DEFAULT_MAX_LENGTH = 4096;
const DEFAULT_MIN_DELAY = 100;
const DEFAULT_HEADINGS = Object.freeze({
  time: 'Time',
  context: 'Context',
  error: 'Error',
  extras: 'Extras',
});
const DEFAULT_INCLUDE_EXTRAS = true;
const DEFAULT_RETRY_ATTEMPTS = 3;
const DEFAULT_RETRY_INITIAL_DELAY = 500;
const DEFAULT_RETRY_BACKOFF = 2;
const DEFAULT_RETRY_MAX_DELAY = 10000;
const DEFAULT_REQUEST_TIMEOUT_MS = 10000;
const DEFAULT_MAX_QUEUE_SIZE = 1000;
const DEFAULT_OVERFLOW_STRATEGY: TelegramQueueOverflowStrategy = 'dropOldest';
const DEFAULT_DEDUP_WINDOW_MS = 0;
const TRUNCATION_SUFFIX = '...';
const MARKDOWN_SPECIAL = /[\\_*[`]/;
const MARKDOWN_V2_SPECIAL = /[\\_*[\]()~`>#+=|{}.!-]/;
const HTML_VOID_TAGS = new Set(['br']);
const HTML_ENTITY_PATTERN = /^&(?:#\d+|#x[\da-f]+|[a-z][a-z0-9]+);$/i;
const DEFAULT_REDACT_KEYS = Object.freeze([
  'token',
  'password',
  'secret',
  'authorization',
  'cookie',
  'apikey',
]);
export const REDACTED_VALUE = '[REDACTED]';

const PINO_LEVEL_VALUES = Object.freeze({
  trace: 10,
  debug: 20,
  info: 30,
  warn: 40,
  error: 50,
  fatal: 60,
  silent: Number.POSITIVE_INFINITY,
});

type ConfigurationErrorCode = 'MISSING_BOT_TOKEN' | 'NO_CHAT_TARGET';

function createConfigurationError(message: string, code: ConfigurationErrorCode) {
  const error = new Error(message) as Error & { code: ConfigurationErrorCode };
  error.code = code;
  return error;
}

/**
 * Проверяет и нормализует опции транспорта, заполняя значения по умолчанию.
 *
 * @param options Исходные пользовательские опции.
 * @returns Нормализованный набор опций, готовый к работе транспорта.
 */
export function normalizeOptions(options: TelegramTransportOptions): NormalizedDeliveryOptions {
  if (!options || typeof options !== 'object') {
    throw new Error('Опции транспорта должны быть объектом');
  }

  const botToken = typeof options.botToken === 'string' ? options.botToken.trim() : '';
  if (!botToken) {
    throw createConfigurationError('Необходимо указать botToken', 'MISSING_BOT_TOKEN');
  }

  const targets = normalizeTargets(options);
  if (!targets.length) {
    throw createConfigurationError('Не найдено ни одного целевого чата', 'NO_CHAT_TARGET');
  }

  const proxyUrl = parseProxyUrl(options.proxyUrl);
  if (proxyUrl && options.send !== undefined) {
    throw new ProxyConfigurationError('proxyUrl нельзя использовать вместе с send');
  }
  const parseMode = options.parseMode ?? 'HTML';
  if (parseMode !== 'HTML' && parseMode !== 'Markdown' && parseMode !== 'MarkdownV2')
    throw new Error('Неизвестный parseMode');
  const includeContext = options.includeContext ?? true;
  const contextKeys = Array.isArray(options.contextKeys)
    ? options.contextKeys
    : options.contextKeys
      ? [options.contextKeys]
      : DEFAULT_CONTEXT_KEYS;

  if (!contextKeys.every((key) => typeof key === 'string'))
    throw new Error('contextKeys должен содержать строки');
  if (
    options.extraKeys != null &&
    (!Array.isArray(options.extraKeys) ||
      !options.extraKeys.every((key) => typeof key === 'string'))
  )
    throw new Error('extraKeys должен быть массивом строк');
  const maxMessageLength = options.maxMessageLength ?? DEFAULT_MAX_LENGTH;
  if (!Number.isSafeInteger(maxMessageLength) || maxMessageLength < 1) {
    throw new Error('maxMessageLength должен быть положительным целым числом');
  }
  const minLevel = resolveMinLevel(options.minLevel);

  for (const name of [
    'retryAttempts',
    'retryInitialDelay',
    'retryMaxDelay',
    'retryBackoffFactor',
    'minDelayBetweenMessages',
  ] as const) {
    if (options[name] != null && !Number.isFinite(options[name]))
      throw new Error(name + ' должен быть конечным числом');
  }
  const retryAttempts = Math.max(1, Math.floor(options.retryAttempts ?? DEFAULT_RETRY_ATTEMPTS));
  if (!Number.isSafeInteger(retryAttempts))
    throw new Error('retryAttempts вне безопасного диапазона');
  const retryInitialDelay = Math.max(0, options.retryInitialDelay ?? DEFAULT_RETRY_INITIAL_DELAY);
  const retryBackoffFactor = Math.max(1, options.retryBackoffFactor ?? DEFAULT_RETRY_BACKOFF);
  const retryMaxDelay = Math.max(
    retryInitialDelay,
    options.retryMaxDelay ?? DEFAULT_RETRY_MAX_DELAY,
  );
  const requestTimeoutMs = normalizeRequestTimeoutMs(options.requestTimeoutMs);
  const maxQueueSize = normalizeMaxQueueSize(options.maxQueueSize);
  const overflowStrategy = normalizeOverflowStrategy(options.overflowStrategy);
  const dedupWindowMs = normalizeDedupWindowMs(options.dedupWindowMs);
  const { dedupMaxEntries } = options;
  if (
    dedupMaxEntries !== undefined &&
    (!Number.isSafeInteger(dedupMaxEntries) || dedupMaxEntries < 1)
  )
    throw new Error('dedupMaxEntries должен быть положительным целым числом');
  const redactKeys = normalizeRedactKeys(options.redactKeys);
  const formatPreset = normalizeFormatPreset(options.formatPreset);

  return {
    botToken,
    proxyUrl,
    targets,
    parseMode,
    disableNotification: options.disableNotification ?? false,
    disableWebPagePreview: options.disableWebPagePreview ?? true,
    includeTimestamp: options.includeTimestamp ?? true,
    includeErrorStack: options.includeErrorStack ?? true,
    includeContext,
    contextKeys: [...contextKeys],
    includeExtras: options.includeExtras ?? DEFAULT_INCLUDE_EXTRAS,
    extraKeys: options.extraKeys?.slice(),
    redactKeys,
    maxMessageLength,
    splitLongMessages: options.splitLongMessages ?? false,
    dedupWindowMs,
    dedupMaxEntries,
    minDelayBetweenMessages: Math.max(0, options.minDelayBetweenMessages ?? DEFAULT_MIN_DELAY),
    minLevel,
    maxQueueSize,
    overflowStrategy,
    retryAttempts,
    retryInitialDelay,
    retryBackoffFactor,
    retryMaxDelay,
    proxyRetryAfterLimit: Math.max(0, options.retryMaxDelay ?? DEFAULT_RETRY_MAX_DELAY),
    requestTimeoutMs,
    formatMessage: options.formatMessage ?? resolveBuiltInFormatter(formatPreset),
    onDeliveryError: options.onDeliveryError,
    send: options.send,
    headings: {
      ...DEFAULT_HEADINGS,
      ...(options.headings ?? {}),
    },
  };
}

/**
 * Преобразует описание целевых чатов в унифицированный массив.
 *
 * @param options Опции транспорта с произвольным описанием chatId.
 * @returns Массив целевых чатов.
 */
function normalizeTargets(options: TelegramTransportOptions): NormalizedTelegramChatTarget[] {
  const raw = Array.isArray(options.chatId) ? options.chatId : [options.chatId];
  const threadId = coerceThreadId(options.threadId);

  return raw
    .map((entry) => normalizeTarget(entry, threadId))
    .filter((target): target is NormalizedTelegramChatTarget => Boolean(target));
}

/**
 * Нормализует единичное описание чата.
 *
 * @param entry Исходное описание чата или строки с chatId.
 * @param defaultThread Общая тема по умолчанию.
 * @returns Структура целевого чата или null, если найти chatId не удалось.
 */
function normalizeTarget(
  entry: RawChatTarget,
  defaultThread?: number,
): NormalizedTelegramChatTarget | null {
  if (entry == null) return null;
  const target = typeof entry === 'object' ? entry : { chatId: entry };
  const { threadId, minLevel } = target;
  const chatId = typeof target.chatId === 'string' ? target.chatId.trim() : target.chatId;
  if (typeof chatId === 'string' ? !chatId : !Number.isSafeInteger(chatId)) return null;
  return {
    chatId,
    threadId: coerceThreadId(threadId) ?? defaultThread,
    minLevel: resolveTargetMinLevel(minLevel),
  };
}

/**
 * Приводит значение идентификатора темы к числу, если возможно.
 * Принимает number, numeric string, игнорирует пустые строки и NaN.
 */
function coerceThreadId(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.trunc(value) : undefined;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return undefined;
    return Math.trunc(parsed);
  }
  return undefined;
}

function getNamedLevel(name: string): number | undefined {
  return Object.prototype.hasOwnProperty.call(PINO_LEVEL_VALUES, name)
    ? PINO_LEVEL_VALUES[name as keyof typeof PINO_LEVEL_VALUES]
    : undefined;
}

// В отличие от порога, запись допускает только конечные уровни и канонические числовые строки.
export function resolveLogLevel(level: unknown): number | undefined {
  if (typeof level === 'string') {
    const named = getNamedLevel(level.trim().toLowerCase());
    if (named !== undefined) return Number.isFinite(named) ? named : undefined;

    const numeric = Number(level);
    if (String(numeric) !== level) return undefined;
    level = numeric;
  }
  return typeof level === 'number' && Number.isFinite(level) ? level : undefined;
}

function resolveMinLevel(level: TelegramTransportOptions['minLevel']): number {
  if (level === undefined || level === null) {
    return 0;
  }

  if (typeof level === 'number') {
    if (Number.isNaN(level)) {
      throw new Error('Уровень логирования не может быть NaN');
    }
    if (!Number.isFinite(level)) {
      return level > 0 ? Number.POSITIVE_INFINITY : 0;
    }
    return Math.max(0, level);
  }

  if (typeof level === 'string') {
    const normalized = level.trim().toLowerCase();
    if (!normalized) {
      throw new Error('Уровень логирования не может быть пустой строкой');
    }
    const named = getNamedLevel(normalized);
    if (named !== undefined) return named;
    const parsed = Number(normalized);
    if (!Number.isNaN(parsed)) {
      return Math.max(0, parsed);
    }
  }

  throw new Error('Неизвестный уровень логирования: ' + String(level));
}

function resolveTargetMinLevel(level: TelegramChatTarget['minLevel']): number | undefined {
  if (level === undefined || level === null) {
    return undefined;
  }

  return resolveMinLevel(level);
}

function normalizeRequestTimeoutMs(value: TelegramTransportOptions['requestTimeoutMs']): number {
  if (value === undefined || value === null) {
    return DEFAULT_REQUEST_TIMEOUT_MS;
  }
  if (!Number.isFinite(value)) throw new Error('requestTimeoutMs должен быть конечным числом');
  if (value > 2 ** 31 - 1) throw new Error('requestTimeoutMs превышает предел одного таймера');
  return Math.max(0, Math.trunc(value));
}

function normalizeMaxQueueSize(value: TelegramTransportOptions['maxQueueSize']): number {
  if (value === undefined || value === null) {
    return DEFAULT_MAX_QUEUE_SIZE;
  }
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error('maxQueueSize должен быть числом');
  }
  if (!Number.isFinite(value)) {
    throw new Error('maxQueueSize должен быть конечным числом');
  }
  return Math.max(1, Math.trunc(value));
}

function normalizeDedupWindowMs(value: TelegramTransportOptions['dedupWindowMs']): number {
  if (value === undefined || value === null) {
    return DEFAULT_DEDUP_WINDOW_MS;
  }
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error('dedupWindowMs должен быть числом');
  }
  if (!Number.isFinite(value)) {
    throw new Error('dedupWindowMs должен быть конечным числом');
  }
  return Math.max(0, Math.trunc(value));
}

function normalizeOverflowStrategy(
  value: TelegramTransportOptions['overflowStrategy'],
): TelegramQueueOverflowStrategy {
  if (value === undefined || value === null) {
    return DEFAULT_OVERFLOW_STRATEGY;
  }
  if (value === 'dropOldest' || value === 'dropNewest' || value === 'block') {
    return value;
  }
  throw new Error('Неизвестная стратегия переполнения очереди: ' + String(value));
}

function normalizeFormatPreset(
  value: TelegramTransportOptions['formatPreset'],
): TelegramFormatPreset {
  if (value === undefined || value === null) {
    return 'default';
  }
  if (value === 'default' || value === 'compact' || value === 'verbose') {
    return value;
  }
  throw new Error('Неизвестный встроенный пресет форматирования: ' + String(value));
}

function resolveBuiltInFormatter(
  preset: TelegramFormatPreset,
): NonNullable<NormalizedOptions['formatMessage']> {
  if (preset === 'compact') {
    return createCompactFormatter();
  }
  if (preset === 'verbose') {
    return createVerboseFormatter();
  }
  return createMediaFormatter();
}

function normalizeRedactKeys(value: TelegramTransportOptions['redactKeys']): string[] {
  if (value === undefined || value === null) {
    return [...DEFAULT_REDACT_KEYS];
  }
  if (!Array.isArray(value)) {
    throw new Error('redactKeys должен быть массивом строк');
  }

  const normalized = value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length > 0);

  return Array.from(new Set(normalized));
}

/**
 * Собирает URL вызова метода Telegram Bot API.
 *
 * @param token Токен бота.
 * @param method Имя метода Bot API.
 * @returns Полный URL запроса.
 */
export function buildTelegramUrl(token: string, method: string): string {
  return `${TELEGRAM_BASE_URL}/bot${token}/${method}`;
}

/**
 * Экранирует HTML-символы для безопасной вставки в сообщение.
 *
 * @param value Строка, подлежащая экранированию.
 * @returns Экранированная строка.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeTextEnd(text: string, end: number): number {
  const previous = text.charCodeAt(end - 1);
  const next = text.charCodeAt(end);
  return previous >= 0xd800 && previous <= 0xdbff && next >= 0xdc00 && next <= 0xdfff
    ? end - 1
    : end;
}

/**
 * Обрезает plain-text строку до заданной длины, добавляя многоточие при необходимости.
 *
 * @param text Исходная строка.
 * @param maxLength Максимальный размер строки.
 * @param suffix Окончание, которое входит в лимит длины.
 * @returns Усечённая строка и флаг сокращения.
 */
export function truncateText(
  text: string,
  maxLength: number,
  suffix = TRUNCATION_SUFFIX,
): { text: string; truncated: boolean } {
  if (text.length <= maxLength) {
    return { text, truncated: false };
  }
  if (maxLength <= 0) {
    return { text: '', truncated: text.length > 0 };
  }
  if (maxLength <= suffix.length) {
    return { text: suffix.slice(0, maxLength), truncated: true };
  }
  const sliced = text.slice(0, safeTextEnd(text, maxLength - suffix.length));
  return { text: `${sliced}${suffix}`, truncated: true };
}

export function hasMarkdownSyntax(
  text: string,
  parseMode: NormalizedOptions['parseMode'] | undefined,
): boolean {
  return (
    (parseMode === 'Markdown' && MARKDOWN_SPECIAL.test(text)) ||
    (parseMode === 'MarkdownV2' && MARKDOWN_V2_SPECIAL.test(text))
  );
}

export function truncateCaption(
  text: string,
  maxLength: number,
  parseMode: NormalizedOptions['parseMode'] | undefined,
): { caption: string; parse_mode?: undefined } {
  const limit = Math.min(maxLength, MAX_CAPTION_LENGTH);
  if (parseMode === 'HTML') return { caption: truncateHtml(text, limit).text };

  const suffix = parseMode === 'MarkdownV2' ? '…' : TRUNCATION_SUFFIX;
  const { text: caption, truncated } = truncateText(text, limit, suffix);
  // Срез мог оборвать разметку или экранирование. Без спецсимволов режим безопасен.
  if (truncated && hasMarkdownSyntax(caption, parseMode)) {
    return { caption, parse_mode: undefined };
  }
  return { caption };
}

export function readCaptionRange(entity: unknown, index: number) {
  // Как JSON.stringify для элемента массива: поля разметки могут быть только в toJSON.
  if (entity && typeof entity === 'object' && 'toJSON' in entity) {
    const { toJSON } = entity;
    if (typeof toJSON === 'function') entity = toJSON.call(entity, String(index));
  }
  return isCaptionRange(entity) ? entity : undefined;
}

function isCaptionRange(entity: unknown): entity is { offset: number; length: number } {
  if (!entity || typeof entity !== 'object' || !('offset' in entity) || !('length' in entity))
    return false;
  const { offset, length } = entity;
  return (
    typeof offset === 'number' &&
    Number.isSafeInteger(offset) &&
    offset >= 0 &&
    typeof length === 'number' &&
    Number.isSafeInteger(length) &&
    length > 0
  );
}

/** Диапазоны заданы в UTF-16 для обычного текста, без добавленного многоточия. */
export function truncateCaptionWithEntities(
  text: string,
  maxLength: number,
  entities: unknown[],
): { caption: string; caption_entities: unknown[] } {
  const { text: caption, truncated } = truncateText(text, Math.min(maxLength, MAX_CAPTION_LENGTH));
  if (!truncated) return { caption, caption_entities: entities };

  const prefixLength = Math.max(0, caption.length - TRUNCATION_SUFFIX.length);
  const clipped = [];
  for (const [index, item] of entities.entries()) {
    const entity = readCaptionRange(item, index);
    if (!entity || entity.offset >= prefixLength) continue;
    const { offset, length } = entity;
    const end = Math.min(offset + length, prefixLength);
    if (safeTextEnd(text, offset) !== offset || safeTextEnd(text, end) !== end) continue;
    clipped.push(end === offset + length ? entity : { ...entity, length: end - offset });
  }
  return { caption, caption_entities: clipped };
}

/**
 * Обрезает HTML-текст, не разрывая теги и HTML entities и закрывая открытые теги.
 *
 * @param text Исходная строка с HTML-разметкой.
 * @param maxLength Максимальный размер строки.
 * @returns Усечённая безопасная HTML-строка и флаг сокращения.
 */
export function truncateHtml(
  text: string,
  maxLength: number,
): { text: string; truncated: boolean } {
  if (text.length <= maxLength) {
    return { text, truncated: false };
  }
  if (maxLength <= 0) {
    return { text: '', truncated: text.length > 0 };
  }
  if (maxLength <= TRUNCATION_SUFFIX.length) {
    return { text: TRUNCATION_SUFFIX.slice(0, maxLength), truncated: true };
  }

  const tokens = tokenizeHtml(text);
  let prefix = '';
  let currentLength = 0;
  let openTags: HtmlOpenTag[] = [];

  for (const token of tokens) {
    const nextLength = currentLength + token.value.length;
    const nextOpenTags = updateOpenTags(openTags, token);
    const closingTags = buildClosingTags(nextOpenTags);

    if (nextLength + TRUNCATION_SUFFIX.length + closingTags.length > maxLength) {
      break;
    }

    prefix += token.value;
    currentLength = nextLength;
    openTags = nextOpenTags;
  }

  if (!prefix) {
    return { text: TRUNCATION_SUFFIX.slice(0, maxLength), truncated: true };
  }

  return {
    text: `${prefix}${TRUNCATION_SUFFIX}${buildClosingTags(openTags)}`,
    truncated: true,
  };
}

/**
 * Разбивает текст, пропуская только целиком пробельные части, непригодные для sendMessage.
 *
 * @param text Исходная строка.
 * @param maxLength Максимальная длина одной части.
 * @returns Последовательность частей в исходном порядке.
 */
export function splitText(text: string, maxLength: number): string[] {
  if (maxLength <= 0) {
    return [truncateText(text, maxLength).text];
  }
  if (text.length <= maxLength) {
    return [text];
  }

  const parts: string[] = [];
  let index = 0;

  while (index < text.length) {
    const end = safeTextEnd(text, index + maxLength);
    // При лимите 1 не разрываем единственную кодовую точку из двух единиц UTF-16.
    const next = end > index ? end : index + 2;
    const part = text.slice(index, next);
    if (/\S/.test(part)) parts.push(part);
    index = next;
  }

  return parts;
}

/**
 * Разбивает HTML-текст на несколько валидных частей, не разрывая теги и entities.
 *
 * @param text Исходная строка с HTML-разметкой.
 * @param maxLength Максимальная длина одной части.
 * @returns Последовательность HTML-safe частей.
 */
export function splitHtml(text: string, maxLength: number): string[] {
  if (maxLength <= 0) {
    return [truncateHtml(text, maxLength).text];
  }
  if (text.length <= maxLength) {
    return [text];
  }

  const parts: string[] = [];
  let openTags: HtmlOpenTag[] = [];
  let currentPart = '';
  let hasContent = false;
  let closing = '';
  let offset = 0;
  for (const token of tokenizeHtml(text)) {
    const nextOpenTags = updateOpenTags(openTags, token);
    const nextClosing = nextOpenTags === openTags ? closing : buildClosingTags(nextOpenTags);
    const required = token.value.length + nextClosing.length;
    if (currentPart.length + required > maxLength) {
      if (hasContent) parts.push(currentPart + closing);
      currentPart = buildOpeningTags(openTags);
      hasContent = false;
    }
    if (currentPart.length + required > maxLength) {
      const remaining = buildOpeningTags(openTags) + text.slice(offset);
      parts.push(truncateHtml(remaining, maxLength).text);
      return parts;
    }
    currentPart += token.value;
    if (!hasContent) hasContent = hasHtmlContent(token);
    openTags = nextOpenTags;
    closing = nextClosing;
    offset += token.value.length;
  }
  if (hasContent) parts.push(currentPart + closing);
  return parts;
}

function hasHtmlContent({ kind, value }: HtmlToken): boolean {
  if (kind === 'tag') return false;
  if (kind === 'entity' && value.startsWith('&#')) {
    // Учитываем и десятичные (&#10;), и шестнадцатеричные (&#xA;) пробельные символы.
    const code = Number('0' + value.slice(2, -1));
    return code > 0x10ffff || /\S/.test(String.fromCodePoint(code));
  }
  return /\S/.test(value);
}

/**
 * Форматирует временную метку в ISO-строку.
 *
 * @param time Временная отметка или строка с датой.
 * @returns Строка в формате ISO 8601.
 */
export function formatTimestamp(time?: number | string): string {
  if (time === undefined) {
    return new Date().toISOString();
  }

  const date = new Date(time);
  if (Number.isNaN(date.getTime())) {
    return typeof time === 'string' ? time : String(time);
  }

  return date.toISOString();
}

/**
 * Гарантирует, что значение представлено массивом.
 *
 * @param value Значение или массив значений.
 * @returns Массив значений.
 */
export function ensureArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value];
}

/**
 * Создаёт копию значения с редактированием чувствительных ключей.
 *
 * @param value Исходное значение для форматирования.
 * @param redactKeys Ключи, значения которых заменяются маркером.
 * @returns Новая структура данных без мутации исходного значения.
 */
export function redactSensitiveData(value: unknown, redactKeys: string[]): unknown {
  if (redactKeys.length === 0) {
    return cloneUnknownValue(value);
  }

  const redactSet = new Set(redactKeys.map((item) => item.toLowerCase()));
  return cloneUnknownValue(value, redactSet);
}

function cloneUnknownValue(value: unknown, redactSet?: ReadonlySet<string>): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => cloneUnknownValue(item, redactSet));
  }

  if (value instanceof Date) {
    return new Date(value);
  }

  if (typeof value !== 'object') {
    return value;
  }

  const entries = Object.entries(value);
  const clone = Object.create(Object.getPrototypeOf(value)) as Record<string, unknown>;

  for (const [key, entryValue] of entries) {
    clone[key] = redactSet?.has(key.toLowerCase())
      ? REDACTED_VALUE
      : cloneUnknownValue(entryValue, redactSet);
  }

  return clone;
}

type HtmlTokenKind = 'text' | 'entity' | 'tag';
type HtmlTagKind = 'open' | 'close' | 'self';

interface HtmlToken {
  kind: HtmlTokenKind;
  value: string;
  tagKind?: HtmlTagKind;
  tagName?: string;
}

interface HtmlOpenTag {
  name: string;
  value: string;
}

function* tokenizeHtml(text: string): Generator<HtmlToken> {
  let index = 0;

  while (index < text.length) {
    const tagToken = readHtmlTagToken(text, index);
    if (tagToken) {
      yield tagToken;
      index += tagToken.value.length;
      continue;
    }

    const entityToken = readHtmlEntityToken(text, index);
    if (entityToken) {
      yield entityToken;
      index += entityToken.value.length;
      continue;
    }

    const codePoint = text.codePointAt(index);
    if (codePoint === undefined) {
      break;
    }

    const value = String.fromCodePoint(codePoint);
    yield { kind: 'text', value };
    index += value.length;
  }
}

function readHtmlTagToken(text: string, index: number): HtmlToken | undefined {
  if (text[index] !== '<') {
    return undefined;
  }

  const closingIndex = text.indexOf('>', index + 1);
  if (closingIndex === -1) {
    return undefined;
  }

  const value = text.slice(index, closingIndex + 1);
  const content = value.slice(1, -1).trim();
  if (!content || content.startsWith('!') || content.startsWith('?')) {
    return { kind: 'tag', value, tagKind: 'self' };
  }

  if (content.startsWith('/')) {
    const tagName = extractHtmlTagName(content.slice(1));
    return {
      kind: 'tag',
      value,
      tagKind: tagName ? 'close' : 'self',
      tagName,
    };
  }

  const normalizedContent = content.replace(/\/\s*$/, '').trim();
  const tagName = extractHtmlTagName(normalizedContent);
  if (!tagName) {
    return { kind: 'tag', value, tagKind: 'self' };
  }

  return {
    kind: 'tag',
    value,
    tagKind: /\/\s*$/.test(content) || HTML_VOID_TAGS.has(tagName) ? 'self' : 'open',
    tagName,
  };
}

function readHtmlEntityToken(text: string, index: number): HtmlToken | undefined {
  if (text[index] !== '&') {
    return undefined;
  }

  const closingIndex = text.slice(index, index + 32).indexOf(';');
  if (closingIndex === -1) {
    return undefined;
  }

  const value = text.slice(index, index + closingIndex + 1);
  if (!HTML_ENTITY_PATTERN.test(value)) {
    return undefined;
  }

  return {
    kind: 'entity',
    value,
  };
}

function extractHtmlTagName(value: string): string | undefined {
  const match = /^([a-z][a-z0-9-]*)/i.exec(value.trim());
  return match?.[1].toLowerCase();
}

function updateOpenTags(openTags: HtmlOpenTag[], token: HtmlToken): HtmlOpenTag[] {
  if (token.kind !== 'tag' || !token.tagName) {
    return openTags;
  }

  if (token.tagKind === 'open') {
    return [
      ...openTags,
      {
        name: token.tagName,
        value: token.value,
      },
    ];
  }

  if (token.tagKind === 'close' && openTags[openTags.length - 1]?.name === token.tagName) {
    return openTags.slice(0, -1);
  }

  return openTags;
}

function buildOpeningTags(openTags: HtmlOpenTag[]): string {
  return openTags.map((tag) => tag.value).join('');
}

function buildClosingTags(openTags: HtmlOpenTag[]): string {
  return [...openTags]
    .reverse()
    .map((tag) => `</${tag.name}>`)
    .join('');
}

export interface RequestDeadline {
  readonly at: number;
  expire(): never;
}

interface RequestTimeoutContext {
  signal?: AbortSignal;
  deadline?: RequestDeadline;
  dispose: (abortOnDispose?: boolean) => void;
  didTimeout: () => boolean;
}

export async function waitForDelay(ms: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  // Node заменяет задержку больше signed int32 на 1 мс. Не повторяем раньше подсказки.
  const maxTimerDelay = 2 ** 31 - 1;
  for (let remaining = Math.ceil(ms); remaining > 0; remaining -= maxTimerDelay) {
    await new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(
        () => {
          signal.removeEventListener('abort', abort);
          resolve();
        },
        Math.min(remaining, maxTimerDelay),
      );
      signal.addEventListener('abort', abort, { once: true });
    });
    signal.throwIfAborted();
  }
}

/**
 * Создаёт AbortSignal с ограничением по времени для HTTP-запросов.
 *
 * @param timeoutMs Максимальное время ожидания в миллисекундах. 0 отключает таймаут.
 * @param parentSignal Сигнал закрытия транспорта, независимый от дедлайна запроса.
 * @returns Контекст с сигналом, функцией очистки таймера и флагом срабатывания.
 */
export function createRequestTimeout(
  timeoutMs: number,
  parentSignal?: AbortSignal,
): RequestTimeoutContext {
  const hasDeadline = Number.isFinite(timeoutMs) && timeoutMs > 0;
  if (!hasDeadline && !parentSignal) {
    return {
      dispose: () => {},
      didTimeout: () => false,
    };
  }

  const controller = new AbortController();
  let timedOut = false;
  const abortOnTimeout = () => {
    timedOut = true;
    controller.abort();
  };
  const deadline: RequestDeadline | undefined = hasDeadline
    ? {
        at: performance.now() + timeoutMs,
        expire: () => {
          abortOnTimeout();
          throw controller.signal.reason;
        },
      }
    : undefined;
  const timer = deadline && setTimeout(abortOnTimeout, timeoutMs);

  timer?.unref();

  // Даже без таймера у каждой попытки свой сигнал, чтобы её очистка не отменяла транспорт.
  const abort = () => {
    clearTimeout(timer);
    controller.abort(parentSignal?.reason);
  };
  if (parentSignal?.aborted) abort();
  else parentSignal?.addEventListener('abort', abort, { once: true });

  return {
    signal: controller.signal,
    deadline,
    dispose: (abortOnDispose) => {
      clearTimeout(timer);
      parentSignal?.removeEventListener('abort', abort);
      // Ранний fetch удерживает подписку до abort(), даже если ответ уже прочитан.
      if (abortOnDispose) controller.abort();
    },
    didTimeout: () => timedOut,
  };
}
