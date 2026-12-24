# 072. Проверить асинхронный отказ onDeliveryError

Ветка: `cycles/072`. Вход: `4c8127cdf14d5adfea61abc2fc4df13a78288bd5`.

## Исходное состояние

В 071 проверен обычный throw. Promise.reject требует отдельной проверки после завершения микрозадач.

Наблюдение до решения:

```json
1
```

## Выбор

1. Проверить асинхронный отказ onDeliveryError.
2. Ожидать обработчик внутри очереди.

Выбран первый вариант. Зависший наблюдатель не должен блокировать send. Проверяем перехват в пределах оборота цикла событий.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const saved=console.error;let n=0;try{console.error=()=>n++;await run({formatMessage:()=>{throw Error('invalid')},onDeliveryError:async()=>{throw Error('observer')}});await new Promise(setImmediate);return n}finally{console.error=saved}
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  4 passed (4).

Изменения: `tests/stream-boundaries.test.ts`. После изменения:

```json
1
```

**Решение (проверено).** Синхронное и асинхронное исключение наблюдателя проверяются тестом. finish не обязан ждать стороннего наблюдателя.
