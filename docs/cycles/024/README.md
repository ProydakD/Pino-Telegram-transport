# 024. Маскировать весь блок ошибки по ключу err

Ветка: `cycles/024`. Вход: `bbc5b6761c0ae3a331993c7dc81dd4d5c9e8dd98`.

## Исходное состояние

Текущая проверка распространяется только на message и stack внутри err. Родительское поле уже извлечено.

Наблюдение до решения:

```json
true
```

## Выбор

1. Маскировать весь блок ошибки по ключу err.
2. Требовать перечисления каждого внутреннего ключа.

Выбран первый вариант. Семантика верхнего ключа совпадёт с решением для контекста.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return (await run({redactKeys:['ERR']},[{level:50,err:{message:'MARKER',stack:'TRACE'}}])).text.includes('MARKER')
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  8 passed (8).

Изменения: `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
false
```

**Решение (исправлено).** При явном указании err вместо содержимого выводится единый маркер.
