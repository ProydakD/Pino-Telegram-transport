# 073. Отчитываться о каждом отброшенном событии

Ветка: `cycles/073`. Вход: `a69f25d897fb333515d0a59acf6473641cd7aa59`.

## Исходное состояние

Promise.all для строк одного chunk завершается на первом отказе. Остальные переполнения не видны, а callback может опередить отправку.

Наблюдение до решения:

```json
[[["a","b"],1],[["a","e"],1]]
```

## Выбор

1. Отчитываться о каждом отброшенном событии.
2. Собрать ошибки только после Promise.allSettled.

Выбран первый вариант. Нужно сразу сообщать о переполнении, но не завершать write до последней принятой задачи.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all(['dropNewest','dropOldest'].map(async overflowStrategy=>{const {errors,sent}=await run({overflowStrategy,maxQueueSize:1,formatMessage:({log})=>({text:log.msg})},['a','b','c','d','e'].map(msg=>({level:30,msg})));return [sent.map(p=>p.text),errors.length]}))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  6 passed (6).

Изменения: `src/index.ts`, `tests/stream-boundaries.test.ts`. После изменения:

```json
[[["a","b"],3],[["a","e"],3]]
```

**Решение (исправлено).** Обработку отказов перенесли к отдельным done. Оба режима дают три ошибки для пяти строк при одном занятом и одном ожидающем месте.
