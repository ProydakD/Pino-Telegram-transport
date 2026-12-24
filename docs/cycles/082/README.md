# 082. Исключить пустой блок ошибки

Ветка: `cycles/082`. Вход: `098dadb83accbac16c498e4f661439238083fec9`.

## Исходное состояние

Если есть только стек и он выключен в 081, после сериализации остаётся пустой объект Error.

Наблюдение до решения:

```json
[true,true,true]
```

## Выбор

1. Исключить пустой блок ошибки.
2. Показывать сообщение-заглушку.

Выбран первый вариант. У отсутствующего описания нет полезной нагрузки. Пропускаем весь блок, не добавляя выдуманное сообщение.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([{stack:'TRACE'},{},{message:'ok'}].map(async err=>(await run({includeErrorStack:false},[{level:50,err}])).text.includes('Error:')))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  15 passed (15).

Изменения: `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[false,false,true]
```

**Решение (исправлено).** Пропускаем ошибку без видимых полей. Строковые и структурированные сообщения остаются.
