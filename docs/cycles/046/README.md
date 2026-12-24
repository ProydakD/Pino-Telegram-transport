# 046. Проверять числа для задержек и backoff

Ветка: `cycles/046`. Вход: `d6b4f005d08158f1d12ddccae4dcec2e9a7cf02c`.

## Исходное состояние

Как и в 045, NaN проходит через Math.max, а бесконечная задержка не заканчивается.

Наблюдение до решения:

```json
[false,false,false,false]
```

## Выбор

1. Проверять числа для задержек и backoff.
2. В каждой точке ожидания переходить на нулевую паузу.

Выбран первый вариант. Валидируем при инициализации до первого сообщения, сохраняя различие обычного и прокси-лимита.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return ['retryInitialDelay','retryMaxDelay','retryBackoffFactor','minDelayBetweenMessages'].map(key=>{try{normalize({[key]:Infinity});return false}catch(e){return e.message.includes(key)}})
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  12 passed (12).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
[true,true,true,true]
```

**Решение (исправлено).** Общая проверка на конечное число применяется к четырём параметрам и бюджету попыток. Для интервала между сообщениями ввели нижний предел 0.
