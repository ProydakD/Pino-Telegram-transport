# 015. Учитывать режим форматтера при усечении

Ветка: `cycles/015`. Вход: `39fe6d64992514ae28bdb14c44df42ffb0d75fe3`.

## Исходное состояние

buildRequests определяет parse_mode для split из extra. До него ensureMaxLength использует только глобальную настройку.

Наблюдение до решения:

```json
"<b>abcdef..."
```

## Выбор

1. Учитывать режим форматтера при усечении.
2. Всегда применять HTML независимо от extra.

Выбран первый вариант. Согласуем фактический запрос и усечение, не меняя результат при отсутствии переопределения.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return (await run({parseMode:'Markdown',maxMessageLength:12,formatMessage:()=>({text:'<b>abcdefghi</b>',extra:{parse_mode:'HTML'}})})).text
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  1 passed (1).

Изменения: `src/index.ts`, `src/formatter.ts`, `tests/capture.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
"<b>ab...</b>"
```

**Решение (исправлено).** Общий resolveMessageParseMode определяет режим как для split, так и для усечения. Добавили тест на отличающийся глобальный режим.
