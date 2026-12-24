# 070. Проверить onIdle при отказе задачи

Ветка: `cycles/070`. Вход: `53302961c4f34de7da7b87be3443cb6270953a3c`.

## Исходное состояние

После 069 ожидающие продвигаются синхронно. Важно, чтобы onIdle не срабатывал до последней задачи при исключении в середине.

Наблюдение до решения:

```json
[[1,2,3,"idle"],["fulfilled","rejected","fulfilled"]]
```

## Выбор

1. Проверить onIdle при отказе задачи.
2. Останавливать очередь на первой ошибке.

Выбран первый вариант. Проверяем порядок исполнения и независимое завершение каждого done.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const q=new TaskQueue({maxSize:1});const order=[];const a=[1,2,3].map(n=>q.push(async()=>{order.push(n);if(n===2)throw Error('fixture')}).done);const idle=q.onIdle().then(()=>order.push('idle'));const states=await Promise.allSettled(a);await idle;return [order,states.map(x=>x.status)]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Ошибка средней задачи не помешала третьей. onIdle завершился после трёх запусков.
