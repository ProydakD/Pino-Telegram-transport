# 053. Не вычислять ключ при выключенной дедупликации

Ветка: `cycles/053`. Вход: `cb9f0708d95287ff04f3df70d46a2aee308a5de6`.

## Исходное состояние

processLog строит ключ даже при стандартном dedupWindowMs = 0. Проверяем, обращается ли внутренний сериализатор к метаданным пользовательского send.

Наблюдение до решения:

```json
[1,1]
```

## Выбор

1. Не вычислять ключ при выключенной дедупликации.
2. Ускорять сортировку ключей для всех сообщений.

Выбран первый вариант. Если результат не нужен, дешевле не обходить дерево лога.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let reads=0;const {sent}=await run({formatMessage:()=>({text:'ok',extra:{meta:{get label(){reads++;return 'custom'}}}})});return [sent.length,reads]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/dedup-boundaries.test.ts` — Tests  1 passed (1).

Изменения: `src/index.ts`, `tests/dedup-boundaries.test.ts`. После изменения:

```json
[1,0]
```

**Решение (оптимизация).** При нулевом окне createTextMessageDedupKey больше не вызывается. Получатель видит исходные метаданные.
