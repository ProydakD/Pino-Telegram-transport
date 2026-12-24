# 054. Сравнивать метаданные независимо от порядка ключей

Ветка: `cycles/054`. Вход: `eefae77033a4af51d2295afb7d5ab1cf8b6335f5`.

## Исходное состояние

Лог канонизируется, а объект extra с теми же данными в другом порядке даёт разные ключи.

Наблюдение до решения:

```json
2
```

## Выбор

1. Сравнивать метаданные независимо от порядка ключей.
2. Исключить из сравнения все метаданные.

Выбран первый вариант. Сохраняем различия в настройках уведомлений и других значимых полях.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let n=0;const {sent}=await run({dedupWindowMs:3000,formatMessage:()=>({text:'msg',extra:{meta:++n===1?{a:1,b:2}:{b:2,a:1}}})},[{level:40},{level:40}]);return sent.length
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/dedup-boundaries.test.ts` — Tests  2 passed (2).

Изменения: `src/text-message-deduper.ts`, `tests/dedup-boundaries.test.ts`. После изменения:

```json
1
```

**Решение (исправлено).** Применили стабильный обход также к метаданным без text. Тест проверяет и изменение значения.
