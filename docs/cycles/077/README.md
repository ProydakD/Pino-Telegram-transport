# 077. Защитить несколько ожидающих flush

Ветка: `cycles/077`. Вход: `0488c2b2acf60a189d0a6cf3b8ece2eb85d93034`.

## Исходное состояние

После 076 список ожидания должен пережить синхронный старт следующей записи и несколько подписчиков.

Наблюдение до решения:

```json
[[],["sent","sent",1,2]]
```

## Выбор

1. Защитить несколько ожидающих flush.
2. Разрешать только один ожидающий callback.

Выбран первый вариант. Разные потребители могут запросить flush одновременно, и каждый должен дождаться обеих записей.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let release;const gate=new Promise(r=>release=r);const out=[];const s=transport({...defaults,send:async()=>{await gate;out.push('sent')}});s.write('{}\n');s.write('{}\n');const f=[1,2].map(n=>new Promise(r=>s.flush(()=>{out.push(n);r()})));await new Promise(setImmediate);const before=out.slice();release();await Promise.all(f);s.end();return [before,out]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  8 passed (8).

Изменения: `tests/stream-boundaries.test.ts`. После изменения:

```json
[[],["sent","sent",1,2]]
```

**Решение (проверено).** Закрепили ожидание двух write двумя callback, отсутствие раннего завершения и порядок уведомлений.
