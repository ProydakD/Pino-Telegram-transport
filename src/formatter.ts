import {
  escapeHtml,
  MAX_CAPTION_LENGTH,
  formatTimestamp,
  redactSensitiveData,
  REDACTED_VALUE,
  truncateHtml,
  truncateText,
} from './utils';
import { FormatMessageInput, FormatMessageResult, NormalizedOptions, PinoLog } from './types';

const LEVEL_LABELS: Record<number, string> = {
  10: 'TRACE',
  20: 'DEBUG',
  30: 'INFO',
  40: 'WARN',
  50: 'ERROR',
  60: 'FATAL',
};

const LEVEL_ICONS: Record<string, string> = {
  TRACE: '🔍',
  DEBUG: '🐛',
  INFO: 'ℹ️',
  WARN: '⚠️',
  ERROR: '❗',
  FATAL: '💀',
};

const RESERVED_FIELDS = new Set(['level', 'time', 'msg', 'context', 'err']);

/**
 * Формирует полезную нагрузку для Telegram-сообщения на основе записи pino.
 * При наличии пользовательского форматтера делегирует работу ему, иначе использует формат по умолчанию.
 *
 * @param input Данные о логе и целевом чате, полученные от транспорта.
 * @param options Нормализованные опции транспорта.
 * @returns Текст сообщения и дополнительные поля для Telegram.
 */
export async function buildMessage(
  input: FormatMessageInput,
  options: NormalizedOptions,
): Promise<FormatMessageResult> {
  const result = options.formatMessage
    ? await options.formatMessage(input)
    : buildDefaultMessage(input, options);

  if ((result.method ?? 'sendMessage') === 'sendMessage' && options.splitLongMessages) {
    return result;
  }

  if (result.method === 'sendPhoto' || result.method === 'sendDocument') {
    const source = typeof result.extra?.caption === 'string' ? result.extra.caption : result.text;
    const mode = resolveMessageParseMode(result.extra, options.parseMode);
    const truncate = mode === 'HTML' ? truncateHtml : truncateText;
    const { text } = truncate(source, Math.min(options.maxMessageLength, MAX_CAPTION_LENGTH));
    return { ...result, text, extra: { ...result.extra, caption: text } };
  }
  return ensureMaxLength(
    result,
    options.maxMessageLength,
    resolveMessageParseMode(result.extra, options.parseMode),
  );
}

/**
 * Формирует сообщение в стандартном HTML-формате, добавляя уровень, время, контекст и ошибки.
 *
 * @param input Данные о логе и назначении сообщения.
 * @param options Нормализованные опции транспорта.
 * @returns Сообщение с текстом и дополнительными параметрами.
 */
export function buildDefaultMessage(
  input: FormatMessageInput,
  options: NormalizedOptions,
): FormatMessageResult {
  const { log } = input;
  const levelLabel = resolveLevel(log.level);
  const levelIcon = LEVEL_ICONS[levelLabel] ?? '';
  const message = sanitizeMessage(log.msg);
  const headings = options.headings;

  const header = `${levelIcon ? `${levelIcon} ` : ''}${levelLabel} — <b>${message}</b>`;
  const parts = [header];
  if (options.includeTimestamp !== false)
    parts.push(`<b>${escapeHtml(headings.time)}:</b> ${escapeHtml(formatTimestamp(log.time))}`);

  const context = extractContext(log, options);
  if (context !== undefined && context !== null) {
    parts.push(
      formatContextBlock(headings.context, redactSensitiveData(context, options.redactKeys)),
    );
  }

  const error = extractError(log, options);
  if (error) {
    parts.push(formatContextBlock(headings.error, error));
  }

  const extras = extractExtras(log, options);
  if (extras) {
    parts.push(
      formatContextBlock(headings.extras, redactSensitiveData(extras, options.redactKeys)),
    );
  }

  const textContent = parts.join('\n');
  return { text: textContent, extra: {} };
}

/**
 * Формирует компактное сообщение в одну основную строку и короткие JSON-блоки без verbose-разметки.
 *
 * @param input Данные о логе и назначении сообщения.
 * @param options Нормализованные опции транспорта.
 * @returns Сообщение с коротким заголовком и дополнительными компактными блоками.
 */
export function buildCompactMessage(
  input: FormatMessageInput,
  options: NormalizedOptions,
): FormatMessageResult {
  const { log } = input;
  const levelLabel = resolveLevel(log.level);
  const levelIcon = LEVEL_ICONS[levelLabel] ?? '';
  const message = sanitizeMessage(log.msg);
  const headings = options.headings;

  const timestamp =
    options.includeTimestamp === false ? '' : ` ${escapeHtml(formatTimestamp(log.time))}`;
  const header = `${levelIcon ? `${levelIcon} ` : ''}${levelLabel}${timestamp} ${message}`;
  const parts: string[] = [header];

  const context = extractContext(log, options);
  if (context !== undefined && context !== null) {
    parts.push(
      formatCompactBlock(headings.context, redactSensitiveData(context, options.redactKeys)),
    );
  }

  const error = extractError(log, options);
  if (error) {
    parts.push(formatCompactBlock(headings.error, error));
  }

  const extras = extractExtras(log, options);
  if (extras) {
    parts.push(
      formatCompactBlock(headings.extras, redactSensitiveData(extras, options.redactKeys)),
    );
  }

  return { text: parts.join('\n'), extra: {} };
}

/**
 * Преобразует числовой уровень pino в строковый ярлык.
 *
 * @param level Числовой уровень логирования.
 * @returns Название уровня в верхнем регистре.
 */
function resolveLevel(level?: number): string {
  if (typeof level !== 'number' || !Number.isFinite(level)) {
    return 'INFO';
  }
  return LEVEL_LABELS[level] ?? `LEVEL ${level}`;
}

/**
 * Экранирует HTML, чтобы текст безопасно отображался в Telegram.
 *
 * @param message Исходное сообщение лога.
 * @returns Подготовленная строка для отправки в Telegram.
 */
function sanitizeMessage(message: unknown): string {
  if (typeof message === 'string') return escapeHtml(message);
  if (typeof message === 'number' || typeof message === 'boolean') return String(message);
  return 'Message is missing';
}

/**
 * Извлекает пользовательский контекст из записи pino согласно настройкам транспорта.
 *
 * @param log Исходный лог pino.
 * @param options Нормализованные опции транспорта.
 * @returns Контекст или undefined, если контекст отключён.
 */
function extractContext(log: PinoLog, options: NormalizedOptions): unknown {
  if (!options.includeContext) {
    return undefined;
  }
  for (const key of options.contextKeys) {
    if (Object.prototype.hasOwnProperty.call(log, key)) {
      return options.redactKeys.includes(key.toLowerCase()) ? REDACTED_VALUE : log[key];
    }
  }
  return undefined;
}

/**
 * Форматирует объекты для отображения в секциях Context/Extras/Error.
 *
 * @param title Заголовок блока.
 * @param value Значение, которое нужно вывести.
 * @returns HTML-блок с заголовком и содержимым в теге <pre>.
 */
function formatContextBlock(title: string, value: unknown): string {
  const rendered = escapeHtml(JSON.stringify(value, null, 2));
  return `<b>${escapeHtml(title)}:</b>\n<pre>${rendered}</pre>`;
}

function formatCompactBlock(title: string, value: unknown): string {
  const rendered = JSON.stringify(value);
  const safeValue = escapeHtml(rendered ?? 'null');
  return `<pre>${escapeHtml(title)}=${safeValue}</pre>`;
}

function extractError({ err }: PinoLog, options: NormalizedOptions): unknown {
  if (!err) return undefined;
  if (options.redactKeys.includes('err')) return REDACTED_VALUE;
  const message = typeof err === 'string' ? err : err.message;
  const stack =
    typeof err === 'string' || options.includeErrorStack === false ? undefined : err.stack;
  if (message === undefined && stack === undefined) return undefined;
  const payload = { message, stack };
  return redactSensitiveData(payload, options.redactKeys);
}

/**
 * Формирует секцию Extras на основе настроек includeExtras и списка ключей.
 *
 * @param log Исходный лог pino.
 * @param options Нормализованные опции транспорта.
 * @returns Объект с дополнительными полями или undefined.
 */
function extractExtras(
  log: PinoLog,
  options: NormalizedOptions,
): Record<string, unknown> | undefined {
  if (!options.includeExtras) {
    return undefined;
  }

  const explicitKeys = options.extraKeys?.filter((key) => !RESERVED_FIELDS.has(key));
  if (explicitKeys) {
    const picked = explicitKeys
      .map((key) => [key, (log as Record<string, unknown>)[key]] as const)
      .filter(([, value]) => value !== undefined);
    if (picked.length === 0) {
      return undefined;
    }
    return Object.fromEntries(picked);
  }

  const entries = Object.entries(log).filter(([key, value]) => {
    if (RESERVED_FIELDS.has(key) || options.contextKeys.includes(key)) {
      return false;
    }
    return value !== undefined;
  });
  if (entries.length === 0) {
    return undefined;
  }
  return Object.fromEntries(entries);
}

/**
 * Контролирует длину текста сообщения и добавляет уведомление при усечении.
 *
 * @param result Результат форматтера.
 * @param maxLength Максимальная длина, допустимая Telegram.
 * @param parseMode Режим разметки, определяющий безопасный способ усечения и notice.
 * @returns Обновлённый результат с учётом ограничений длины.
 */
function ensureMaxLength(
  result: FormatMessageResult,
  maxLength: number,
  parseMode: NormalizedOptions['parseMode'],
): FormatMessageResult {
  const { text, extra, method } = result;
  const truncate = parseMode === 'HTML' ? truncateHtml : truncateText;
  const { text: trimmed, truncated } = truncate(text, maxLength);
  if (!truncated) {
    return { text: trimmed, extra, method };
  }

  const notice =
    parseMode === 'HTML'
      ? `\n\n<b>Сообщение обрезано из-за ограничения Telegram</b>`
      : `\n\n[Сообщение обрезано из-за ограничения Telegram]`;

  if (notice.length >= maxLength) {
    return { text: trimmed, extra, method };
  }

  const { text: finalText } = truncate(text, maxLength - notice.length);
  return { text: `${finalText}${notice}`, extra, method };
}

export function resolveMessageParseMode(
  extra: FormatMessageResult['extra'],
  fallback: NormalizedOptions['parseMode'],
): NormalizedOptions['parseMode'] {
  const mode = extra?.parse_mode;
  return mode === 'HTML' || mode === 'Markdown' || mode === 'MarkdownV2' ? mode : fallback;
}
