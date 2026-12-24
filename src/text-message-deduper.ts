import { PinoLog, TelegramChatTarget, TelegramMessagePayload, TelegramRequest } from './types';

interface TextMessageDeduperOptions {
  windowMs?: number;
  maxEntries?: number;
  now?: () => number;
}

/**
 * Подавляет повторную доставку одинаковых текстовых событий в пределах заданного окна.
 * Ключ строится по target, стабильному представлению лога без top-level `time`
 * и метаданным `sendMessage`-запросов без поля `text`.
 */
export class TextMessageDeduper {
  private readonly windowMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;
  private lastTime = -Infinity;
  private readonly deliveredAtByKey = new Map<string, number>();

  constructor(options: TextMessageDeduperOptions = {}) {
    this.windowMs = options.windowMs ?? 0;
    this.maxEntries = options.maxEntries ?? Infinity;
    this.now = options.now ?? (() => Date.now());
  }

  shouldSuppress(key: string | undefined): boolean {
    if (!key || this.windowMs <= 0) {
      return false;
    }

    const currentTime = this.now();
    this.pruneExpiredEntries(currentTime);

    const deliveredAt = this.deliveredAtByKey.get(key);
    if (deliveredAt === undefined) {
      return false;
    }

    return currentTime - deliveredAt < this.windowMs;
  }

  remember(key: string | undefined): void {
    if (!key || this.windowMs <= 0) {
      return;
    }

    const currentTime = this.now();
    this.pruneExpiredEntries(currentTime);
    this.deliveredAtByKey.delete(key);
    this.deliveredAtByKey.set(key, currentTime);
    if (this.deliveredAtByKey.size > this.maxEntries) {
      const oldest = this.deliveredAtByKey.keys().next();
      if (!oldest.done) this.deliveredAtByKey.delete(oldest.value);
    }
  }

  private pruneExpiredEntries(currentTime: number): void {
    // Порядок вставки совпадает с временем доставки до обратного скачка часов.
    if (currentTime < this.lastTime) this.deliveredAtByKey.clear();
    this.lastTime = currentTime;
    for (const [key, deliveredAt] of this.deliveredAtByKey) {
      if (currentTime - deliveredAt < this.windowMs) break;
      this.deliveredAtByKey.delete(key);
    }
  }
}

export function createTextMessageDedupKey(
  log: PinoLog,
  target: TelegramChatTarget,
  requests: TelegramRequest[],
): string | undefined {
  const textRequests = requests.filter(
    (request): request is Extract<TelegramRequest, { method: 'sendMessage' }> =>
      request.method === 'sendMessage',
  );

  if (textRequests.length === 0 || textRequests.length !== requests.length) {
    return undefined;
  }

  return JSON.stringify(
    {
      target: {
        chatId: target.chatId,
        threadId: target.threadId,
      },
      log: removeTopLevelTime(log),
      requestMetadata: textRequests.map((request) => ({
        method: request.method,
        payload: removeMessageText(request.payload),
      })),
    },
    stableDedupReplacer,
  );
}

function removeTopLevelTime(log: PinoLog): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(log).filter((entry): entry is [string, unknown] => entry[0] !== 'time'),
  );
}

function removeMessageText(payload: TelegramMessagePayload): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(payload).filter((entry): entry is [string, unknown] => entry[0] !== 'text'),
  );
}

// JSON.stringify вызывает toJSON (URL, Date, Buffer) до сортировки ключей в replacer.
function stableDedupReplacer(_key: string, value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;

  if (value instanceof Uint8Array) {
    return {
      type: 'Uint8Array',
      data: Array.from(value.values()),
    };
  }

  if (value instanceof ArrayBuffer) {
    return {
      type: 'ArrayBuffer',
      data: Array.from(new Uint8Array(value).values()),
    };
  }

  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)),
  );
}
