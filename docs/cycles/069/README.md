# 069. Обеспечить честное ограничение очереди block

Ветка: `cycles/069`. Вход: `cdb629f20a4dad3cdfc61a70be8ee30720bdc730`.

## Исходное состояние

При одновременных push все вызовы await waitForSpace видят свободную очередь до фактической вставки. Проверяем число ready до снятия блокировки.

Наблюдение до решения:

```json
[[1,2,3,4],[1,2,3,4]]
```

## Выбор

1. Обеспечить честное ограничение очереди block.
2. Заменить block на dropNewest при всплеске.

Выбран первый вариант. Ожидающие должны получить место в порядке поступления без потери данных.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let release;const gate=new Promise(r=>release=r);const q=new TaskQueue({maxSize:1,overflowStrategy:'block'});const ran=[],ready=[];const a=[1,2,3,4].map(n=>{const h=q.push(async()=>{ran.push(n);await gate});h.ready.then(()=>ready.push(n));return h.done});await new Promise(setImmediate);const before=ready.slice();release();await Promise.all(a);return [before,ran]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/queue-boundaries.test.ts` — Tests  1 passed (1).

Изменения: `src/rate-limiter.ts`, `tests/queue-boundaries.test.ts`. После изменения:

```json
[[1,2],[1,2,3,4]]
```

**Решение (исправлено).** Вместо конкурирующих пробуждений сохраняем FIFO ожидающих и переводим по одному на каждое свободное место. Сразу готовы активная и одна ожидающая задача.
