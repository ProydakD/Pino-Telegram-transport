# Configuration

English version · [Русская версия](configuration.ru.md)

## Transport Options

| Option                    | Type                                                                                 | Default value                                                            | Description                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `botToken`                | `string`                                                                             | —                                                                        | Telegram bot token (required).                                                           |
| `proxyUrl`                | `string` | — | HTTP(S) CONNECT or SOCKS5 proxy for all built-in delivery methods. Cannot be combined with `send`. |
| `chatId`                  | `string \| number \| RawChatTarget[]`                                                | —                                                                        | One or more destinations. Supports arrays and `{ chatId, threadId, minLevel }` objects.            |
| `threadId`                | `number`                                                                             | —                                                                        | Default topic for all messages; overridden by `target.threadId`.                         |
| `parseMode`               | `'HTML' \| 'Markdown' \| 'MarkdownV2'`                                               | `'HTML'`                                                                 | Controls Telegram text formatting.                                                       |
| `disableNotification`     | `boolean`                                                                            | `false`                                                                  | Sends silent messages.                                                                   |
| `disableWebPagePreview`   | `boolean`                                                                            | `true`                                                                   | Disables link previews for `sendMessage`.                                                |
| `includeTimestamp`        | `boolean`                                                                            | `true`                                                                   | Show the timestamp in built-in presets. Setting this to false does not change the log.   |
| `includeErrorStack` | `boolean` | `true` | Include the stack trace. Set to false to keep just the error message. |
| `includeContext`          | `boolean`                                                                            | `true`                                                                   | Adds the `Context` block with user data.                                                 |
| `contextKeys`             | `string \| string[]`                                                                 | `['context', 'ctx']`                                                     | Keys used to read the context payload.                                                   |
| `includeExtras`           | `boolean`                                                                            | `true`                                                                   | Adds the `Extras` section with remaining fields.                                         |
| `extraKeys`               | `string[]`                                                                           | —                                                                        | Whitelists fields that appear in `Extras`.                                               |
| `redactKeys`              | `string[]`                                                                           | `['token', 'password', 'secret', 'authorization', 'cookie', 'apiKey']`   | Redacts sensitive keys inside the `Context`, `Error`, and `Extras` blocks. An empty array disables the default redaction list. |
| `maxMessageLength`        | `number`                                                                             | `4096`                                                                   | Maximum text length. Remember the 1024-character caption limit for media.                |
| `splitLongMessages`       | `boolean`                                                                            | `false`                                                                  | Splits long text messages into multiple HTML-safe parts. Media captions still use truncation. |
| `dedupMaxEntries`         | `number`                                                                             | unlimited                                                                | Positive integer. Caps the number of keys per stream when deduplication is enabled.      |
| `dedupWindowMs`           | `number`                                                                             | `0`                                                                      | Suppresses repeated `sendMessage` events inside a time window. Matching is scoped by target and log content without the top-level `time` field. |
| `minDelayBetweenMessages` | `number`                                                                             | `100`                                                                    | Minimum delay (ms) between messages for the same chat.                                   |
| `minLevel`                | `number \| 'trace' \| 'debug' \| 'info' \| 'warn' \| 'error' \| 'fatal' \| 'silent'` | `0`                                                                      | Global baseline threshold for the transport. Use `target.minLevel` for stricter per-destination routing. |
| `maxQueueSize`            | `number`                                                                             | `1000`                                                                   | Maximum number of pending tasks in the in-memory delivery queue. Minimum value is `1`.   |
| `overflowStrategy`        | `'dropOldest' \| 'dropNewest' \| 'block'`                                            | `'dropOldest'`                                                           | Queue overflow behaviour: replace the oldest task, drop the new one, or wait for space.  |
| `failOnInitError`         | `boolean`                                                                            | `false`                                                                  | Throw instead of disabling for missing token, no valid chats or invalid proxy configuration. |
| `retryAttempts`           | `number`                                                                             | `3`                                                                      | Total number of delivery attempts, including the first one.                              |
| `retryInitialDelay`       | `number`                                                                             | `500`                                                                    | Initial delay (ms) before retrying.                                                      |
| `retryBackoffFactor`      | `number`                                                                             | `2`                                                                      | Exponential backoff multiplier.                                                          |
| `retryMaxDelay`           | `number`                                                                             | `10000`                                                                  | Backoff limit in ms. Also the largest HTTP(S) proxy `Retry-After` that permits a retry. |
| `requestTimeoutMs`        | `number`                                                                             | `10000`                                                                  | Deadline per delivery attempt in milliseconds, including proxy setup. Set `0` to disable the client's deadline. |
| `formatPreset`            | `'default' \| 'compact' \| 'verbose'`                                                | `'default'`                                                              | Selects a built-in formatter preset. `default` is kept for backward compatibility and is equivalent to `verbose`. Prefer presets over callback formatters for `transport.target`. |
| `formatMessage`           | `FormatMessageFn`                                                                    | `createMediaFormatter()`                                                 | Custom message formatter.                                                                |
| `onDeliveryError`         | `(error, payload?, method?) => void`                                                 | —                                                                        | Delivery error handler.                                                                  |
| `send`                    | `(payload, method) => Promise<void>`                                                 | —                                                                        | Custom delivery implementation instead of the built-in HTTP client.                      |
| `headings`                | `Partial<FormatterHeadings>`                                                         | `{ time: 'Time', context: 'Context', error: 'Error', extras: 'Extras' }` | Overrides default headings used by the formatter.                                        |

## Default Formatter

Local preview with synthetic data. This uses a direct stream and does not send anything to Telegram:

```js
const transport = require('pino-telegram-logger-transport').default;
const stream = transport({
  botToken: '0:fixture',
  chatId: 7,
  includeTimestamp: false,
  includeErrorStack: false,
  dedupWindowMs: 3000,
  dedupMaxEntries: 50,
  send: async (payload) => { console.log(payload.text); },
});
const row = JSON.stringify({ level: 50, msg: 'Job failed', err: { message: 'offline', stack: 'TRACE' } });
stream.end(row + '\n' + row + '\n');
```

- Uses level emojis (`🔍`, `🐛`, `ℹ️`, `⚠️`, `❗️`, `💀`) and block headings.
- Truncates the message according to `maxMessageLength` without breaking HTML tags or entities.
- With `splitLongMessages: true`, long messages are split into parts. Parts containing only whitespace or empty HTML tags are skipped. Whitespace in other parts is preserved.
- With `dedupWindowMs > 0`, repeated text events for the same target are suppressed inside the configured window.
- Escapes HTML via `escapeHtml` to keep the markup safe.
- The `verbose` preset matches the existing detailed default renderer and keeps separate `Time`, `Context`, `Error`, and `Extras` blocks.
- The `compact` preset emits a short `LEVEL + time + message` line and collapses `Context`, `Error`, and `Extras` into compact JSON blocks.
- For `parseMode: 'HTML'`, use only tags supported by the Telegram Bot API: `b/strong`, `i/em`, `u/ins`, `s/strike/del`, `a`, `code`, `pre`, nested `pre` + `code class="language-..."`, `blockquote` (including `expandable`), `tg-spoiler`, `tg-emoji`.
- Named HTML entities in the Bot API are limited to `&lt;`, `&gt;`, `&amp;`, and `&quot;`; the transport also encodes apostrophes as `&#39;`.

## Level routing and display

A record must meet both the global `minLevel` and the chat's threshold. Equality is enough. A chat can only raise the global threshold: with a global minimum of `warn`, a chat set to `info` receives `warn`, `error` and `fatal`, while a chat set to `error` receives only `error` and `fatal` among the standard levels.

The filter recognizes `trace`, `debug`, `info`, `warn`, `error` and `fatal` regardless of case or surrounding whitespace. It also accepts finite numbers and their exact `String(n)` representations. For example, `50`, `"50"` and `" ERROR "` are equivalent. Levels `"0"` and `"55"` compare as numbers. A missing or unrecognized `level` (such as `"critical"`, `"050"`, `"5e1"`, `"0x32"` or `"50.0"`) passes any finite threshold. Setting `minLevel: 'silent'` blocks every record for the transport or that chat.

The display label does not set the priority. Built-in formatters show `55` and `"55"` as `LEVEL 55`, and `critical` as `LEVEL critical`. Use names starting with a letter, followed by letters, digits, hyphens or underscores. Even if the formatter displays `INFO` for an unknown value, the filter does not substitute `30`. Custom `formatMessage` callbacks and deduplication see the original `log.level`.

## Media Formatter

`createMediaFormatter` evaluates a log record and picks the proper Bot API method.

| Log key            | Purpose                                                                                    | Default key        |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------ |
| `messageType`      | Chooses the method (`text`, `photo`, `document`).                                          | `messageType`      |
| `mediaUrl`         | URL of the media file.                                                                     | `mediaUrl`         |
| `mediaBuffer`      | Binary data (`Buffer`, `Uint8Array`, `ArrayBuffer`, `{ type: 'Buffer', data: number[] }`). | `mediaBuffer`      |
| `mediaFilename`    | Filename when sending a document.                                                          | `mediaFilename`    |
| `mediaContentType` | MIME type of the media payload.                                                            | `mediaContentType` |
| `caption`          | Caption limited by `captionMaxLength` (1024 by default).                                   | `caption`          |

Override these keys with `createMediaFormatter({ typeKey, urlKey, bufferKey, ... })` when your schema differs.

## Client Behaviour

The active send does not count towards `maxQueueSize`. In `block` mode the parser waits for admission before consuming another record. This does not limit incoming chunk size. With `dropOldest` or `dropNewest`, each dropped record reports `QUEUE_OVERFLOW` to `onDeliveryError` if configured. A formatter failure at one destination does not stop the others. `silent` also excludes records without a level. On a direct stream, `flush(callback)` waits for complete lines but does not terminate a partial line: call `end()` to process the final record without LF.

With deduplication enabled, every destination and topic uses its own key per event. For example, 100 events across two chats need at least 200 keys. At `dedupMaxEntries` the oldest successful delivery is evicted, so a repeat may pass before the window expires. Suppressed repeats do not extend the window. The limit counts keys, not bytes.

- Without `proxyUrl` the client uses the process's `fetch`, including on Node 18.13–18.16. On those versions it releases each attempt's signal after reading the response to avoid retaining memory. If `fetch` is unavailable, the direct transport (unless configured with `send`) and CLI network commands fail before connecting. Cancellation on `destroy()` is preserved, including with `requestTimeoutMs: 0`. Set `proxyUrl: process.env.TELEGRAM_PROXY_URL` in the transport options (worker or direct stream) to opt into a proxy. The transport does not read that variable automatically. A dispatcher set in the main thread is not automatically inherited by a Pino worker.
- Use a server URL such as `http://proxy.example:8080`, `https://proxy.example:8443`, or `socks5h://proxy.example:1080`. URL-encode credentials if supplied. SOCKS5 requires both username and password or neither; each provided field must be 1–255 UTF-8 bytes after decoding. HTTP(S) Basic usernames cannot contain a colon, even URL-encoded; passwords can. MTProxy links are not supported.
- With `socks5://` the client resolves the Bot API hostname and can try another resolved address if SOCKS CONNECT fails for the chosen address, including on reply `8` (unsupported address type). With a positive `requestTimeoutMs`, each CONNECT except the last gets the time left in the attempt after the handshake divided by the number of addresses still to try (including the current one). A stalled response closes that socket and advances to the next address within the same attempt; the last address remains bounded by the overall deadline. A zero timeout adds no such limit. With `socks5h://` the proxy resolves the name; reply `8` ends the delivery without retrying or resolving the name locally. A proxy failure never triggers a direct connection.
- Proxied requests use Node HTTPS with TLS verification enabled. Text, photos, documents, and topic messages use the same route; a transport reuses its established tunnels when the server supports keep-alive. An invalid URL or a conflict with `send` is an initialization error.
- Proxied GET and JSON requests do not require `fetch`, including on Node 18 with `--no-experimental-fetch`. Binary multipart uploads still require the built-in Web APIs.
- If the proxy hostname resolves to multiple addresses, the next TCP dial starts immediately after a refusal or after a short delay if the first dial is still pending and the deadline allows it. Only the first connected socket proceeds to the proxy handshake. The HTTPS proxy and the Bot API certificates are checked separately against their respective hosts.
- Each attempt shares one `requestTimeoutMs` deadline (`10000` ms by default) across DNS, connection establishment, sending, and reading the response. Set `0` to disable the deadline without disabling cancellation by `destroy()`.
- The in-memory delivery queue is capped by `maxQueueSize` (`1000` tasks by default).
- Queue overflow follows `overflowStrategy`: `dropOldest`, `dropNewest`, or `block`.
- For a direct transport stream, `end()` drains the queue. `destroy()` instead cancels built-in requests and retry or rate-limit waits, and discards queued logs without reporting a delivery error for the cancellation. It cannot interrupt user code that is already running.
- Deduplication applies only to `sendMessage`; an entry is added to the dedup cache only after all message parts are delivered successfully.
- Missing tokens, no usable chats and proxy configuration errors produce a warning and a no-op stream by default. They throw with `failOnInitError: true`. Tokens and string destinations are trimmed. Blank or non-integral numeric destinations are skipped.
- When upgrading, check option values: invalid values throw regardless of `failOnInitError`. Use positive integers for `maxMessageLength` and optional `dedupMaxEntries`, finite retry and delay settings, and a finite `requestTimeoutMs` up to 2147483647 (0 disables the timer). Use string keys and an exact parse mode from the table.
- The client retries `429`, `5xx`, and temporary network errors (including timeouts before HTTP headers). SOCKS authentication failures, SOCKS CONNECT replies `2` and `7`, and known certificate verification errors on the proxied route are not retried, including weak-key rejections. An unknown `UNSPECIFIED` error alone is not treated as permanent; TLS verification is not relaxed. If reading the body fails after `2xx`, the client does not resend the POST: the server may already have processed it.
- If an HTTP(S) proxy rejects CONNECT with `429` or `5xx`, a permitted retry starts at the next resolved IP after the one that refused the tunnel, if there is another IP. This affects only the current delivery. CONNECT `403`/`407`, certificate errors, and Bot API responses do not trigger this rotation.
- For a retryable CONNECT rejection, a valid proxy `Retry-After` (whole seconds or an HTTP date) sets a minimum wait alongside the normal backoff. Without an unambiguous valid value, only backoff applies. If the hint strictly exceeds `retryMaxDelay`, the current delivery fails immediately, without a wait or another CONNECT. At equality, a retry is still allowed if attempts remain. This threshold uses the configured `retryMaxDelay` even when `retryInitialDelay` is higher; backoff normalization does not raise it.
- The Bot API's `parameters.retry_after` is also a minimum delay before the next attempt, but it is not capped by `retryMaxDelay`.
- If Telegram's response body cannot be read, the delivery error includes the HTTP status but not the raw body.
- A custom `send` function receives `(payload, method)` and may implement any delivery strategy.

## Message Headings

```ts
headings: {
  time: 'Time',
  context: 'Context',
  error: 'Error',
  extras: 'Extras',
}
```

All keys are optional; the transport falls back to defaults when a heading is omitted.

## Context and Extras

The transport checks the record's own properties in `contextKeys` order. The first value other than `null` or `undefined` goes into `Context`, including `false`, `0` or `''`. By default, the transport tries `ctx` after `context: null`.

For example, given `{ context: 'PaymentService', ctx: { requestId: 'REQ-42' }, jobId: 'JOB-7' }`, `Context` shows `PaymentService` and `Extras` contains the `ctx` object and `jobId`. If only `ctx` is present, it appears once in `Context`.

- Without `extraKeys`, the transport excludes the selected context key and the reserved fields `level`, `time`, `msg`, `context` and `err` from `Extras`. Other fields in `contextKeys` remain in `Extras`.
- With `includeContext: false`, automatic selection hides all fields in `contextKeys`. The same applies when the transport encounters a root context key marked for redaction: it displays `[REDACTED]` and stops searching even if the value is `null`.
- An explicit `extraKeys` list selects only the named, non-reserved fields. For example, `extraKeys: ['ctx']` allows `ctx` even with `Context` disabled. An empty list or a list of reserved fields produces no `Extras`. Omit the option for automatic selection. Setting `includeExtras: false` overrides the list.
- `redactKeys` masks root and nested fields in `Context`, `Error` and `Extras` without changing the original record, even with explicit selection. Listing `err` masks the entire error block. The application is responsible for `msg`, explicit captions and custom `formatMessage` output.
- Watch `maxMessageLength` when logging large objects.

## Telegram Limits

- For `sendPhoto` and `sendDocument`, the transport truncates captions to the smaller of 1024 and `maxMessageLength` without splitting. The factory also applies `captionMaxLength` (0–1024, larger values are capped). Explicit `extra.caption` wins over text. Generated captions omit the file URL and byte fields.
- Omitting `extra.parse_mode` inherits the global `parseMode`. Explicitly setting `parse_mode: undefined` disables markup for both truncation and delivery.
- If truncated text (including its notice) or a truncated caption contains special characters for its Markdown or MarkdownV2 mode, the transport omits `parse_mode`. For a long message split into parts, this applies to all parts if the source contains those characters. Markers appear as plain text and original markup `entities` are not carried over. Messages and captions that fit keep their formatting.
- `extra.caption_entities` accepts an array or its JSON representation for URLs, `file_id` and file uploads. If the formatter omits the mode or disables markup (`undefined`, an empty string or case-insensitive `'none'`), these ranges override the global `parseMode`. The global option does not accept `'none'`.
- Supply offsets in the original caption: the transport clips ranges to the retained text, excluding the ellipsis, and drops ranges beyond the cut. The built-in client adjusts offsets for single CR or LF becoming CRLF in multipart, but not for JSON requests or a custom `send`.
- Length counts UTF-16 units including markup. Non-HTML splitting keeps surrogate pairs intact even at width 1, but may split multi-code-point emoji. When an HTML tag and its contents or an entity cannot fit, the remainder may be truncated. Markdown balancing is not checked.
- Maximum document size depends on the bot account (up to 50 MB for standard bots).
- Use URLs and external object storage for bigger assets.
