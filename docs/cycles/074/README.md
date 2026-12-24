# 074. Остановить разбор пакета при заполнении block

Ветка: `cycles/074`. Вход: `65a9dc798421a9703cc8fbd955069e5fe596816c`.

## Исходное состояние

Даже после ограничения ready в 069 транспорт создаёт задачу на каждую строку заранее. Измерим число уже разобранных записей при первой остановленной отправке.

Наблюдение до решения:

```json
[80,80]
```

## Выбор

1. Остановить разбор пакета при заполнении block.
2. Положить все распарсенные объекты в дополнительную очередь.

Выбран первый вариант. Ожидание ready до чтения следующего лога ограничивает количество удерживаемых объектов.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const parse=JSON.parse;let count=0,release;const gate=new Promise(r=>release=r);try{JSON.parse=(s,...args)=>{if(s.includes('probeRow'))count++;return parse(s,...args)};const task=run({maxQueueSize:1,overflowStrategy:'block',send:async()=>gate},Array(80).fill({level:30,msg:'probeRow'}));await new Promise(setImmediate);const before=count;release();await task;return [before,count]}finally{JSON.parse=parse}
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  7 passed (7).

Изменения: `src/index.ts`, `tests/stream-boundaries.test.ts`. После изменения:

```json
[3,80]
```

**Решение (оптимизация).** В block ждём принятия очередной задачи перед чтением следующей строки. Вместо массива Promise ждём onIdle и сразу подписываемся на ошибки done.
