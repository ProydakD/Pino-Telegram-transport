export type ChatIdentifier = string | number;

export type TelegramMethod = 'sendMessage' | 'sendPhoto' | 'sendDocument';
export type TelegramQueueOverflowStrategy = 'dropOldest' | 'dropNewest' | 'block';
export type TelegramFormatPreset = 'default' | 'compact' | 'verbose';

export type PinoLevelName = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal' | 'silent';

export interface TelegramInputFile {
  /** Содержимое файла (Buffer, Uint8Array или ArrayBuffer). */
  data: Buffer | Uint8Array | ArrayBuffer;
  /** Имя файла, которое увидит получатель. */
  filename?: string;
  /** MIME-тип содержимого. */
  contentType?: string;
}

export interface TelegramChatTarget {
  /** Идентификатор чата (отрицательные значения используются для групп). */
  chatId: ChatIdentifier;
  /** Идентификатор темы в супергруппе. */
  threadId?: number;
  /** Минимальный уровень логов для конкретного target. */
  minLevel?: number | PinoLevelName;
}

export type RawChatTarget = ChatIdentifier | TelegramChatTarget;

export interface TelegramBasePayload {
  chat_id: ChatIdentifier;
  parse_mode?: 'HTML' | 'Markdown' | 'MarkdownV2';
  disable_notification?: boolean;
  message_thread_id?: number;
}

export interface TelegramMessagePayload extends TelegramBasePayload {
  text: string;
  disable_web_page_preview?: boolean;
}

export interface TelegramPhotoPayload extends TelegramBasePayload {
  photo: string | TelegramInputFile;
  caption?: string;
  has_spoiler?: boolean;
}

export interface TelegramDocumentPayload extends TelegramBasePayload {
  document: string | TelegramInputFile;
  caption?: string;
  disable_content_type_detection?: boolean;
}

export type TelegramMethodPayloadMap = {
  sendMessage: TelegramMessagePayload;
  sendPhoto: TelegramPhotoPayload;
  sendDocument: TelegramDocumentPayload;
};

export type TelegramSendPayload = TelegramMethodPayloadMap[TelegramMethod];

export type TelegramRequest = {
  [M in TelegramMethod]: {
    method: M;
    payload: TelegramMethodPayloadMap[M];
  };
}[TelegramMethod];

export interface TelegramTransportOptions {
  /** Токен Telegram-бота. */
  botToken: string;
  /** Адрес HTTP(S)- или SOCKS5-прокси. Несовместим с пользовательским send. */
  proxyUrl?: string;
  /** Описание целевых чатов. */
  chatId: RawChatTarget | RawChatTarget[];
  /** Общая тема для всех сообщений (опционально). */
  threadId?: number;
  /** Режим форматирования текста Telegram. */
  parseMode?: 'HTML' | 'Markdown' | 'MarkdownV2';
  /** Отключение push-уведомлений. */
  disableNotification?: boolean;
  /** Запрет предпросмотра ссылок (только для sendMessage). */
  disableWebPagePreview?: boolean;
  /** Добавлять время в заголовок или отдельную строку. */
  includeTimestamp?: boolean;
  /** Добавлять stack в блок ошибки. */
  includeErrorStack?: boolean;
  /** Включать ли пользовательский контекст. */
  includeContext?: boolean;
  /** Ключи, из которых извлекается контекст. */
  contextKeys?: string | string[];
  /** Управление секцией Extras. */
  includeExtras?: boolean;
  /** Белый список полей для секции Extras. */
  extraKeys?: string[];
  /** Ключи, значения которых нужно редактировать в Context/Error/Extras. */
  redactKeys?: string[];
  /** Максимальная длина текстового сообщения. */
  maxMessageLength?: number;
  /** Разбивать ли длинные текстовые сообщения на несколько частей вместо truncation. */
  splitLongMessages?: boolean;
  /** Окно подавления одинаковых текстовых сообщений (мс). 0 отключает dedup. */
  dedupWindowMs?: number;
  /** Максимум ключей в окне. При заполнении удаляется самая ранняя доставка. */
  dedupMaxEntries?: number;
  /** Минимальный интервал между сообщениями в одном чате (мс). */
  minDelayBetweenMessages?: number;
  /** Минимальный уровень логов для отправки (число или название уровня Pino). */
  minLevel?: number | PinoLevelName;
  /** Максимальное количество ожидающих задач во внутренней очереди доставки. */
  maxQueueSize?: number;
  /** Поведение при переполнении внутренней очереди доставки. */
  overflowStrategy?: TelegramQueueOverflowStrategy;
  /** Пробрасывать ли ошибки конфигурации вместо fallback в noop-транспорт. */
  failOnInitError?: boolean;

  /** Пользовательский форматтер сообщения. */
  formatMessage?: (input: FormatMessageInput) => FormatMessageResult | Promise<FormatMessageResult>;
  /** Обработчик ошибок доставки. */
  onDeliveryError?: (
    error: unknown,
    payload?: TelegramSendPayload,
    method?: TelegramMethod,
  ) => void;
  /** Пользовательский способ отправки (для тестов/кастомных клиентов). */
  send?: (payload: TelegramSendPayload, method: TelegramMethod) => Promise<void>;
  /** Кастомные заголовки для форматтера по умолчанию. */
  headings?: Partial<FormatterHeadings>;
  /** Встроенный пресет форматирования для transport.target и простых сценариев. */
  formatPreset?: TelegramFormatPreset;
  /** Количество попыток доставки (включая первую). */
  retryAttempts?: number;
  /** Стартовая пауза перед повторной попыткой (мс). */
  retryInitialDelay?: number;
  /** Множитель экспоненциального backoff. */
  retryBackoffFactor?: number;
  /** Предел backoff и допустимой подсказки Retry-After от CONNECT (мс), не от Bot API. */
  retryMaxDelay?: number;
  /** Таймаут HTTP-запроса к Telegram (мс). 0 отключает таймаут встроенного клиента. */
  requestTimeoutMs?: number;
}

export interface FormatMessageInput {
  log: PinoLog;
  target: TelegramChatTarget;
  options: NormalizedOptions;
}

export interface FormatterHeadings {
  time: string;
  context: string;
  error: string;
  extras: string;
}

export interface FormatMessageResult {
  text: string;
  method?: TelegramMethod;
  extra?: Record<string, unknown>;
}

export interface PinoLog {
  level: number;
  time?: number | string;
  msg?: string;
  context?: unknown;
  err?: { message?: string; stack?: string } & Record<string, unknown>;
  [key: string]: unknown;
}

export interface NormalizedTelegramChatTarget extends Omit<TelegramChatTarget, 'minLevel'> {
  minLevel?: number;
}

export interface NormalizedOptions {
  botToken: string;
  proxyUrl?: URL;
  targets: NormalizedTelegramChatTarget[];
  parseMode: 'HTML' | 'Markdown' | 'MarkdownV2';
  disableNotification: boolean;
  disableWebPagePreview: boolean;
  includeTimestamp?: boolean;
  includeErrorStack?: boolean;
  includeContext: boolean;
  contextKeys: string[];
  includeExtras: boolean;
  extraKeys?: string[];
  redactKeys: string[];
  maxMessageLength: number;
  splitLongMessages: boolean;
  dedupWindowMs: number;
  dedupMaxEntries?: number;
  minDelayBetweenMessages: number;
  minLevel: number;
  maxQueueSize: number;
  overflowStrategy: TelegramQueueOverflowStrategy;
  retryAttempts: number;
  retryInitialDelay: number;
  retryBackoffFactor: number;
  retryMaxDelay: number;
  proxyRetryAfterLimit?: number;
  requestTimeoutMs: number;
  formatMessage?: TelegramTransportOptions['formatMessage'];
  onDeliveryError?: TelegramTransportOptions['onDeliveryError'];
  send?: TelegramTransportOptions['send'];
  headings: FormatterHeadings;
}

export interface NormalizedDeliveryOptions extends NormalizedOptions {
  /** Порог подсказки CONNECT до нормализации предела backoff. */
  proxyRetryAfterLimit: number;
}
