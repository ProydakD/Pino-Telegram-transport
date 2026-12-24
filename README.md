# Pino Telegram transport

[Русский](README.ru.md) · [Quick start](#quick-start) · [Proxy settings](docs/configuration.en.md#client-behaviour) · [Integrations](#framework-integrations)

Send structured [Pino](https://github.com/pinojs/pino) logs to Telegram chats and forum topics. Route warnings and errors to different chats, and attach photos or documents to a log entry.

![A Pino warning travels directly or through a proxy to a Telegram chat.](docs/assets/telegram-routes.svg)

[![npm version](https://img.shields.io/npm/v/pino-telegram-logger-transport?style=flat-square&logo=npm)](https://www.npmjs.com/package/pino-telegram-logger-transport)
[![npm downloads](https://img.shields.io/npm/dm/pino-telegram-logger-transport?style=flat-square)](https://www.npmjs.com/package/pino-telegram-logger-transport)
[![Node.js >=18](https://img.shields.io/node/v/pino-telegram-logger-transport?style=flat-square)](https://www.npmjs.com/package/pino-telegram-logger-transport)
[![License: MIT](https://img.shields.io/npm/l/pino-telegram-logger-transport?style=flat-square)](https://www.npmjs.com/package/pino-telegram-logger-transport)

## Installation

```bash
npm install pino@^10 pino-telegram-logger-transport
```

On Node.js 18, install `pino@^9` instead. Pino 10 requires Node.js 20 or later.

## Quick Start

Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in the application environment. The bot needs permission to post in that chat.

```typescript
import pino from 'pino';

const logger = pino({
  transport: {
    target: 'pino-telegram-logger-transport',
    options: {
      botToken: process.env.TELEGRAM_BOT_TOKEN!,
      chatId: process.env.TELEGRAM_CHAT_ID!,
      minLevel: 'warn',
    },
  },
});

logger.warn({ context: { requestId: '42' } }, 'Worker queue is full');
```

## Default Output

Excerpt from the warning as it appears in the chat (example timestamp):

> ⚠️ WARN — **Worker queue is full**
>
> **Time:** 2025-09-17T16:35:00.000Z
>
> **Context:**
>
> `{ "requestId": "42" }`

If a record contains `err`, the transport adds an **Error** block with the message and stack. Other fields, such as the process ID, appear under **Extras**. Set `includeExtras: false` to hide them.

**Testing from a clone?** [Send one silent test message](docs/examples.en.md#smoke-test-delivery-with-or-without-a-proxy) using `npm run smoke:direct` or `npm run smoke:proxy`.

## Key Features

| Task                 | Transport options                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Route alerts         | Set a global `minLevel` or a threshold per chat or topic. Use `proxyUrl` for HTTP(S) CONNECT or SOCKS5.                         |
| Handle slow delivery | Keep messages in order, cap the queue with `maxQueueSize`, and bound each attempt with `requestTimeoutMs`.                      |
| Keep logs readable   | Mask sensitive fields with `redactKeys`, suppress duplicates with `dedupWindowMs`, or split long text with `splitLongMessages`. |
| Customize output     | Choose `compact` or `verbose`, attach media, or use a custom formatter in direct-stream mode.                                   |

## Requirements

- **Pino 9:** Node.js 18+ · **Pino 10:** Node.js 20+.
- A Telegram bot with write access to every target chat.

## Retry Policy

- Retry delivery on 429 and 5xx responses.
- Tune delays with `retryAttempts`, `retryInitialDelay`, `retryBackoffFactor`, `retryMaxDelay`.
- Bound each attempt with `requestTimeoutMs` (`10000` ms by default). A timeout before the HTTP status can be retried; a broken response body after `2xx` does not repeat the POST.
- Telegram's `parameters.retry_after` sets a minimum wait. The HTTP(S) proxy's `Retry-After` follows [separate rules](docs/configuration.en.md#client-behaviour): a hint above `retryMaxDelay` prevents a retry.
- Set `retryAttempts: 1` to disable retries entirely.

## Working with Media

```typescript
logger.warn({
  messageType: 'photo',
  mediaUrl: 'https://example.com/path/to/photo',
  caption: 'Incident snapshot',
});
```

By default the formatter looks for `messageType` (`text`/`photo`/`document`), `mediaUrl`, `mediaBuffer`, `mediaFilename`, `mediaContentType`, and `caption`.
Binary payloads can be provided as `Buffer`, `Uint8Array`, `ArrayBuffer`, or `{ type: 'Buffer', data: number[] }` objects.
The transport never splits a media `caption`. It truncates it to the smaller of 1024 characters and `maxMessageLength`.

## Custom Headings

```typescript
pino({
  transport: {
    target: 'pino-telegram-logger-transport',
    options: {
      botToken,
      chatId,
      headings: {
        time: 'Time',
        context: 'Context',
        error: 'Error',
        extras: 'Extras',
      },
      extraKeys: ['requestId', 'userId'],
    },
  },
});
```

In this example, only the top-level `requestId` and `userId` fields appear in `Extras`. Omit `extraKeys` for automatic selection. Either `extraKeys: []` or `includeExtras: false` hides the block.

## Custom `send` Function

```typescript
async function sendToQueue(payload: TelegramSendPayload, method: TelegramMethod) {
  console.log('Method:', method);
  console.log('Payload:', JSON.stringify(payload, null, 2));
}
```

The `send` option receives the payload and the selected method. Legacy handlers that expect a single argument remain compatible: the second argument will be ignored.
Pass `send`, `formatMessage`, and `onDeliveryError` only through direct transport creation (`const stream = telegramTransport(options); const logger = pino({}, stream);`).
The `transport.target` mode serializes options and should be treated as serializable-only.

## Framework Integrations

### NestJS

```typescript
import { LoggerModule } from 'nestjs-pino';
import { createNestLoggerOptions } from 'pino-telegram-logger-transport';

LoggerModule.forRoot(
  createNestLoggerOptions(
    {
      botToken: process.env.TELEGRAM_BOT_TOKEN!,
      chatId: process.env.TELEGRAM_CHAT_ID!,
    },
    {
      pinoHttp: {
        level: 'info',
      },
    },
  ),
);
```

### Fastify

```typescript
import fastify from 'fastify';
import { createFastifyLoggerOptions } from 'pino-telegram-logger-transport';

const app = fastify({
  logger: createFastifyLoggerOptions({
    botToken: process.env.TELEGRAM_BOT_TOKEN!,
    chatId: process.env.TELEGRAM_CHAT_ID!,
  }),
});
```

### AWS Lambda

```typescript
import pino from 'pino';
import { createLambdaLoggerOptions } from 'pino-telegram-logger-transport';

const logger = pino(
  createLambdaLoggerOptions({
    botToken: process.env.TELEGRAM_BOT_TOKEN!,
    chatId: process.env.TELEGRAM_CHAT_ID!,
  }),
);

export const handler = async (event: unknown) => {
  logger.info({ event }, 'Lambda invoked');
  // business logic
};
```

## What's New

<details>
<summary>Delivery changes, formatting updates, and a production configuration example</summary>

Recent releases focused on three areas: safer delivery, safer formatting, and lower-noise operations.

### Delivery and runtime hardening

- Node.js 18 support now matches the actual runtime behavior, without a direct runtime dependency on `undici`.
- Slow Bot API calls are bounded with `requestTimeoutMs`, and timeout failures can be retried.
- `logger.flush(callback)` now waits for the real delivery pipeline, including retries and split text messages.
- `maxQueueSize` and `overflowStrategy` keep the in-memory queue bounded when Telegram slows down.
- `failOnInitError` adds a fail-fast startup mode for production deployments.

### Safer formatting and message delivery

- `redactKeys` masks sensitive values inside the built-in `Context`, `Error`, and `Extras` blocks.
- Invalid `time` values no longer crash the formatter.
- HTML truncation is Telegram-safe and no longer breaks tags or entities.
- `splitLongMessages` can send long text logs as ordered parts instead of cutting them off.
- HTML escaping now matches Telegram Bot API constraints more closely.

### Better routing, CLI, and signal-to-noise ratio

- A chat's `minLevel` cannot lower the global threshold. Levels `40`, `"40"` and `"warn"` follow the same [routing rules](docs/configuration.en.md#level-routing-and-display).
- Built-in `formatPreset: 'compact' | 'verbose'` makes it easier to switch between dense operational logs and more detailed output.
- `dedupWindowMs` suppresses repeated text events inside a configurable time window.
- `pino-telegram-cli check --probe-message` verifies real send permissions, not just chat visibility.
- Route text, photos, and documents through an HTTP(S) or SOCKS5 proxy with `proxyUrl`. The CLI accepts the same route via `--proxy-url` or `TELEGRAM_PROXY_URL`.
- `generate-config` hides the bot token unless you pass `--include-token`. Proxy credentials are never included.
- CI and prerelease checks now cover Node.js `18/20/24` and `pino@9/10`.

### Example: production-friendly transport config

```typescript
import pino from 'pino';

const logger = pino({
  transport: {
    target: 'pino-telegram-logger-transport',
    options: {
      botToken: process.env.TELEGRAM_BOT_TOKEN!,
      proxyUrl: process.env.TELEGRAM_PROXY_URL,
      chatId: [
        { chatId: process.env.TELEGRAM_ALERTS_CHAT_ID!, minLevel: 'error' },
        { chatId: process.env.TELEGRAM_WARNINGS_CHAT_ID!, minLevel: 'warn' },
      ],
      requestTimeoutMs: 10_000,
      maxQueueSize: 1_000,
      overflowStrategy: 'dropOldest',
      failOnInitError: true,
      splitLongMessages: true,
      formatPreset: 'compact',
      dedupWindowMs: 30_000,
    },
  },
});
```

</details>

## Documentation

- [Installation](docs/install.en.md)
- [Usage](docs/usage.en.md)
- [Configuration](docs/configuration.en.md)
- [Examples](docs/examples.en.md)
- [FAQ](docs/faq.en.md)
- [CLI reference](docs/cli.en.md)
- [Report a bug or request a feature](https://github.com/ProydakD/Pino-Telegram-transport/issues)

## License

MIT
