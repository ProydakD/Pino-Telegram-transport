# Pino Telegram transport

[English](README.md) · [Быстрый старт](#быстрый-старт) · [Настройка прокси](docs/configuration.ru.md#поведение-клиента) · [Интеграции](#интеграция-с-фреймворками)

Транспорт отправляет структурированные логи [Pino](https://github.com/pinojs/pino) в чаты и темы Telegram. Предупреждения и ошибки можно направлять в разные чаты, а к записи лога — прикладывать фото или документ.

![Предупреждение Pino попадает в чат Telegram напрямую или через прокси.](docs/assets/telegram-routes.svg)

[![npm version](https://img.shields.io/npm/v/pino-telegram-logger-transport?style=flat-square&logo=npm)](https://www.npmjs.com/package/pino-telegram-logger-transport)
[![npm downloads](https://img.shields.io/npm/dm/pino-telegram-logger-transport?style=flat-square)](https://www.npmjs.com/package/pino-telegram-logger-transport)
[![Node.js >=18](https://img.shields.io/node/v/pino-telegram-logger-transport?style=flat-square)](https://www.npmjs.com/package/pino-telegram-logger-transport)
[![License: MIT](https://img.shields.io/npm/l/pino-telegram-logger-transport?style=flat-square)](https://www.npmjs.com/package/pino-telegram-logger-transport)

## Установка

```bash
npm install pino@^10 pino-telegram-logger-transport
```

Для Node.js 18 установите `pino@^9` вместо `pino@^10`. Pino 10 требует Node.js 20 или новее.

## Быстрый старт

Задайте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` в окружении приложения. Боту нужны права на отправку сообщений в этот чат.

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

logger.warn({ context: { requestId: '42' } }, 'Очередь задач заполнена');
```

## Поведение по умолчанию

Фрагмент предупреждения в чате (время приведено для примера):

> ⚠️ WARN — **Очередь задач заполнена**
>
> **Time:** 2025-09-17T16:35:00.000Z
>
> **Context:**
>
> `{ "requestId": "42" }`

Если в записи есть `err`, транспорт добавит блок **Error** с сообщением и стеком. Остальные поля, например идентификатор процесса, попадут в **Extras**. Чтобы их скрыть, задайте `includeExtras: false`.

**Проверяете из клона репозитория?** [Отправьте одно беззвучное тестовое сообщение](docs/examples.ru.md#проверка-отправки-с-прокси-и-без) командой `npm run smoke:direct` или `npm run smoke:proxy`.

## Основные возможности

| Задача               | Как настроить                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Развести оповещения  | Задайте общий `minLevel` или отдельный порог для чата или темы. Для HTTP(S) CONNECT или SOCKS5 укажите `proxyUrl`.                   |
| Ограничить очередь   | Транспорт сохраняет порядок доставки. Задайте предел очереди через `maxQueueSize`, а время одной попытки — через `requestTimeoutMs`. |
| Сохранить читаемость | Скройте чувствительные поля с `redactKeys`, подавите повторы с `dedupWindowMs` или разделите длинный текст с `splitLongMessages`.    |
| Изменить формат      | Выберите `compact` или `verbose`, прикрепите медиа или задайте свой форматтер при прямом создании транспорта.                        |

## Требования

- **Pino 9:** Node.js 18+ · **Pino 10:** Node.js 20+.
- Бот Telegram с правом отправки сообщений в каждый целевой чат.

## Повторы отправки

- Повторяй доставку при ответах 429 и 5xx.
- Настраивай задержки опциями `retryAttempts`, `retryInitialDelay`, `retryBackoffFactor`, `retryMaxDelay`.
- Ограничивай попытку через `requestTimeoutMs` (по умолчанию `10000` мс). Таймаут до HTTP-статуса можно повторить, а обрыв тела после `2xx` не приводит к повтору POST.
- `parameters.retry_after` от Telegram задаёт минимальную паузу. Для `Retry-After` HTTP(S)-прокси действуют [отдельные правила](docs/configuration.ru.md#поведение-клиента), включая отказ при превышении `retryMaxDelay`.
- Отключай повторные попытки значением `retryAttempts: 1`.

## Работа с медиа

```typescript
logger.warn({
  messageType: 'photo',
  mediaUrl: 'https://example.com/path/to/photo',
  caption: 'Снимок инцидента',
});
```

По умолчанию форматтер ищет в логе поля `messageType` (`text`/`photo`/`document`), `mediaUrl`, `mediaBuffer`, `mediaFilename`, `mediaContentType` и `caption`.
Для двоичных вложений принимает `Buffer`, `Uint8Array`, `ArrayBuffer` или объекты `{ type: 'Buffer', data: number[] }`.
Подпись `caption` не разбивается на части. Транспорт обрезает её до меньшего из двух лимитов: 1024 символа и `maxMessageLength`.

## Кастомизация заголовков

```typescript
pino({
  transport: {
    target: 'pino-telegram-logger-transport',
    options: {
      botToken,
      chatId,
      headings: {
        time: 'Время',
        context: 'Контекст',
        error: 'Ошибка',
        extras: 'Дополнительно',
      },
      extraKeys: ['requestId', 'userId'],
    },
  },
});
```

В этом примере в «Дополнительно» попадут только `requestId` и `userId` из корня записи. Уберите `extraKeys` для автоматического выбора полей. При `extraKeys: []` или `includeExtras: false` блок не выводится.

## Пользовательский метод отправки `send`

```typescript
async function sendToQueue(payload: TelegramSendPayload, method: TelegramMethod) {
  console.log('Method:', method);
  console.log('Payload:', JSON.stringify(payload, null, 2));
}
```

Опция `send` получает полезную нагрузку и выбранный метод. Старые обработчики, ожидающие один аргумент, остаются рабочими: второй параметр будет проигнорирован.
Передавай `send`, `formatMessage` и `onDeliveryError` только при прямом создании транспорта (`const stream = telegramTransport(options); const logger = pino({}, stream);`).
Режим `transport.target` сериализует опции и должен использоваться только с сериализуемыми значениями.

## Интеграция с фреймворками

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
  logger.info({ event }, 'Lambda вызвана');
  // бизнес-логика
};
```

## Что нового

<details>
<summary>Что изменилось в транспорте и как настроить его для продакшена</summary>

Последние изменения сосредоточены на трёх вещах: надёжность доставки, безопасное форматирование и снижение шума в Telegram.

### Надёжность доставки и runtime

- Поддержка Node.js 18 теперь соответствует реальному runtime-поведению, без прямой runtime-зависимости от `undici`.
- Медленные запросы к Bot API ограничиваются через `requestTimeoutMs`, а timeout-ошибки можно повторно отправлять.
- `logger.flush(callback)` теперь ждёт реальную доставку, включая retry и все части split-сообщений.
- `maxQueueSize` и `overflowStrategy` ограничивают рост очереди в памяти, когда Telegram отвечает медленно.
- `failOnInitError` добавляет fail-fast режим для production-окружений.

### Безопасность форматирования и доставка длинных сообщений

- `redactKeys` маскирует чувствительные данные в блоках `Context`, `Error` и `Extras`.
- Невалидный `time` больше не ломает форматтер.
- HTML-truncation стал безопасным для Telegram и больше не рвёт теги и entities.
- `splitLongMessages` позволяет отправлять длинные текстовые логи несколькими частями, а не обрезать их целиком.
- HTML-экранирование лучше соответствует ограничениям Telegram Bot API.

### Маршрутизация, CLI и снижение шума

- Порог `minLevel` чата не может ослабить общий. Уровни `40`, `"40"` и `"warn"` проходят одинаковые [правила фильтрации](docs/configuration.ru.md#уровни-маршрутизация-и-отображение).
- Встроенные preset'ы `formatPreset: 'compact' | 'verbose'` позволяют быстро переключаться между коротким и подробным форматом.
- `dedupWindowMs` подавляет повторяющиеся текстовые события в заданном временном окне.
- `pino-telegram-cli check --probe-message` проверяет не только доступ к чату, но и реальные права на отправку.
- `proxyUrl` направляет текст, фото и документы через HTTP(S)- или SOCKS5-прокси. В CLI тот же маршрут задаётся через `--proxy-url` или `TELEGRAM_PROXY_URL`.
- `generate-config` скрывает токен бота, если не указан `--include-token`. Учётные данные прокси не включаются даже с этим флагом.
- CI и prerelease-проверки теперь покрывают Node.js `18/20/24` и `pino@9/10`.

### Пример production-конфигурации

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

## Документация

- [Установка](docs/install.ru.md)
- [Использование](docs/usage.ru.md)
- [Конфигурация](docs/configuration.ru.md)
- [Примеры](docs/examples.ru.md)
- [FAQ](docs/faq.ru.md)
- [CLI](docs/cli.ru.md)
- [Сообщить о баге или предложить улучшение](https://github.com/ProydakD/Pino-Telegram-transport/issues)

## Лицензия

MIT
