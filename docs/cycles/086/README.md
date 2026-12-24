# 086. Не выключать дедлайн из-за бесконечного значения

Ветка: `cycles/086`. Вход: `e993ac26a2b25604fb54bb08833a5e5d6d43eac5`.

## Исходное состояние

Проверка 048 отсекает очень большие конечные значения, но отдельная ветка всё ещё переводит Infinity в 0.

Наблюдение до решения:

```json
["invalid",0,0,0,500]
```

## Выбор

1. Не выключать дедлайн из-за бесконечного значения.
2. Считать Infinity дополнительным способом отключения.

Выбран первый вариант. Для отключения уже документирован ноль. Переход к неограниченному ожиданию должен быть явным.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [NaN,Infinity,-Infinity,0,500].map(requestTimeoutMs=>{try{return normalize({requestTimeoutMs}).requestTimeoutMs}catch{return 'invalid'}})
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  22 passed (22).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
["invalid","invalid","invalid",0,500]
```

**Решение (исправлено).** Отказ для неконечных requestTimeoutMs без изменения обработки нуля и обычных интервалов.
