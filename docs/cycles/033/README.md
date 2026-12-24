# 033. Учитывать явную подпись в общем ограничении

Ветка: `cycles/033`. Вход: `8b616c4a8deb0d0f3349600c3006bcc31d6695f4`.

## Исходное состояние

ensureMaxLength укорачивает text, но при отправке побеждает исходное extra.caption. Получаются два разных лимита.

Наблюдение до решения:

```json
"ABCDEFGHIJKLM"
```

## Выбор

1. Учитывать явную подпись в общем ограничении.
2. Всегда игнорировать extra.caption.

Выбран первый вариант. Сохраняем приоритет явного текста и применяем ограничение к нему перед сборкой payload.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const p=(await run({maxMessageLength:9,formatMessage:()=>({method:'sendPhoto',text:'unused',extra:{photo:'id',caption:'ABCDEFGHIJKLM'}})})).sent[0];return p.caption
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/media-boundaries.test.ts` — Tests  3 passed (3).

Изменения: `src/formatter.ts`, `tests/media-boundaries.test.ts`. После изменения:

```json
"ABCDEF..."
```

**Решение (исправлено).** Для медиа выбираем реальную подпись, учитываем maxMessageLength и верхний предел 1024. Не мутируем extra форматтера.
