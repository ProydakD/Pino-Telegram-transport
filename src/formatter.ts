import {
  escapeHtml,
  formatTimestamp,
  hasMarkdownSyntax,
  redactSensitiveData,
  REDACTED_VALUE,
  truncateCaption,
  truncateCaptionWithEntities,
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

const KNOWN_LEVELS = new Set(Object.values(LEVEL_LABELS));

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

  const { method, extra } = result;
  // Геттеры форматтера должны дать одни и те же значения для усечения и отправки.
  const fields: Record<string, unknown> = { ...extra };
  if (method === 'sendPhoto' || method === 'sendDocument') {
    const caption = 'caption' in fields ? fields.caption : extra?.caption;
    const source = typeof caption === 'string' ? caption : result.text;
    const raw = 'caption_entities' in fields ? fields.caption_entities : extra?.caption_entities;
    const explicitNone =
      typeof fields.parse_mode === 'string' && fields.parse_mode.toLowerCase() === 'none';
    const entities = !fields.parse_mode || explicitNone ? readCaptionEntities(raw) : undefined;
    if (entities) {
      const limited = truncateCaptionWithEntities(source, options.maxMessageLength, entities);
      Object.assign(fields, limited);
      if (!explicitNone) fields.parse_mode = undefined;
      // Пользовательский send получает поле в том же формате, что и у форматтера.
      if (options.send && typeof raw === 'string') {
        fields.caption_entities =
          limited.caption === source ? raw : JSON.stringify(limited.caption_entities);
      }
      return { method, text: limited.caption, extra: fields };
    }

    const mode = resolveMessageParseMode(fields, options.parseMode);
    const limited = truncateCaption(source, options.maxMessageLength, mode);
    Object.assign(fields, limited);
    // После усечения разметки исходные координаты нельзя переносить на новую подпись.
    if (limited.caption !== source) delete fields.caption_entities;
    return { method, text: limited.caption, extra: fields };
  }

  let text = result.text;
  if (text.length > options.maxMessageLength) {
    const mode = resolveMessageParseMode(fields, options.parseMode);
    if (!options.splitLongMessages) text = truncateMessage(text, options.maxMessageLength, mode);
    // Уведомление или граница части могут оборвать Markdown. Не активируем при этом
    // координаты исходного текста, которые Telegram игнорировал при явном режиме.
    if (hasMarkdownSyntax(text, mode)) {
      fields.parse_mode = undefined;
      delete fields.entities;
    }
  }
  return { method, text, extra: fields };
}

function readCaptionEntities(value: unknown): unknown[] | undefined {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : undefined;
  } catch {
    // Невалидные координаты нельзя переносить на усечённый текст.
    return undefined;
  }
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

  appendLogSections(parts, log, options, formatContextBlock);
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
  const timestamp =
    options.includeTimestamp === false ? '' : ` ${escapeHtml(formatTimestamp(log.time))}`;
  const header = `${levelIcon ? `${levelIcon} ` : ''}${levelLabel}${timestamp} ${message}`;
  const parts: string[] = [header];

  appendLogSections(parts, log, options, formatCompactBlock);
  return { text: parts.join('\n'), extra: {} };
}

function appendLogSections(
  parts: string[],
  log: PinoLog,
  options: NormalizedOptions,
  render: typeof formatContextBlock,
): void {
  const { headings, redactKeys } = options;
  const context = extractContext(log, options);
  if (context) parts.push(render(headings.context, redactSensitiveData(context.value, redactKeys)));
  const error = extractError(log, options);
  if (error) parts.push(render(headings.error, error));
  const extras = extractExtras(log, options, context);
  if (extras) parts.push(render(headings.extras, redactSensitiveData(extras, redactKeys)));
}

/**
 * Поддерживает числа, их стандартные строковые представления и имена из formatters.level.
 *
 * @param level Уровень из входной записи.
 * @returns Стандартная метка или исходное имя/число пользовательского уровня.
 */
function resolveLevel(level: unknown): string {
  if (typeof level === 'string') {
    const label = level.trim().toUpperCase();
    if (KNOWN_LEVELS.has(label)) return label;

    const numeric = Number(level);
    if (String(numeric) !== level) {
      // Только имена, не разметка, свойства прототипа или записи вроде 050 и 5e1.
      return /^\p{L}[\p{L}\p{N}_-]*$/u.test(level) && !(level in Object.prototype)
        ? `LEVEL ${level}`
        : 'INFO';
    }
    level = numeric;
  }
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

interface SelectedContext {
  key: string;
  value: unknown;
  redacted: boolean;
}

/**
 * Извлекает пользовательский контекст из записи pino согласно настройкам транспорта.
 *
 * @param log Исходный лог pino.
 * @param options Нормализованные опции транспорта.
 * @returns Выбранное поле или undefined, если контекст отключён или не найден.
 */
function extractContext(log: PinoLog, options: NormalizedOptions): SelectedContext | undefined {
  if (!options.includeContext) {
    return undefined;
  }
  for (const key of options.contextKeys) {
    if (!Object.prototype.hasOwnProperty.call(log, key)) continue;
    if (options.redactKeys.includes(key.toLowerCase()))
      return { key, value: REDACTED_VALUE, redacted: true };
    const value = log[key];
    if (value != null) return { key, value, redacted: false };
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
  const payload = stack === undefined ? { message } : { message, stack };
  return redactSensitiveData(payload, options.redactKeys);
}

/**
 * Формирует секцию Extras на основе настроек includeExtras и списка ключей.
 *
 * @param log Исходный лог pino.
 * @param options Нормализованные опции транспорта.
 * @param context Поле, выбранное для секции Context.
 * @returns Объект с дополнительными полями или undefined.
 */
function extractExtras(
  log: PinoLog,
  options: NormalizedOptions,
  context: SelectedContext | undefined,
): Record<string, unknown> | undefined {
  if (!options.includeExtras) {
    return undefined;
  }

  // Не возвращаем отключённый или скрытый контекст через запасные ключи автоматически.
  const hideAliases = !options.includeContext || context?.redacted;
  const keys =
    options.extraKeys ??
    Object.keys(log).filter((key) =>
      hideAliases ? !options.contextKeys.includes(key) : key !== context?.key,
    );
  const entries = keys
    .filter((key) => !RESERVED_FIELDS.has(key))
    .map((key) => [key, key === context?.key ? context.value : log[key]] as const)
    .filter(([, value]) => value !== undefined);
  if (entries.length === 0) {
    return undefined;
  }
  return Object.fromEntries(entries);
}

/**
 * Усекает длинное сообщение, оставляя место для уведомления, если оно помещается.
 *
 * @param text Исходный текст форматтера.
 * @param maxLength Максимальная длина, допустимая Telegram.
 * @param parseMode Режим разметки, определяющий безопасный способ усечения и notice.
 * @returns Текст в пределах лимита.
 */
function truncateMessage(
  text: string,
  maxLength: number,
  parseMode: NormalizedOptions['parseMode'] | undefined,
): string {
  const truncate = parseMode === 'HTML' ? truncateHtml : truncateText;
  const notice =
    parseMode === 'HTML'
      ? `\n\n<b>Сообщение обрезано из-за ограничения Telegram</b>`
      : `\n\n[Сообщение обрезано из-за ограничения Telegram]`;

  const suffix = notice.length < maxLength ? notice : '';
  return truncate(text, maxLength - suffix.length).text + suffix;
}

export function resolveMessageParseMode(
  extra: FormatMessageResult['extra'],
  fallback: NormalizedOptions['parseMode'],
): NormalizedOptions['parseMode'] | undefined {
  // Как при копировании extra в payload: отсутствие ключа наследует режим, undefined сбрасывает.
  if (!extra || !Object.prototype.propertyIsEnumerable.call(extra, 'parse_mode')) return fallback;
  const mode = extra.parse_mode;
  if (typeof mode !== 'string') return undefined;

  const normalized = mode.toLowerCase();
  if (normalized === 'html') return 'HTML';
  if (normalized === 'markdown') return 'Markdown';
  if (normalized === 'markdownv2') return 'MarkdownV2';
  return undefined;
}
