# 090. Проверить завершение потока при переполнении

Ветка: `cycles/090`. Вход: `e53ad77f7c9750e187f4f2a7c4d3c9d26f41e2cd`.

## Исходное состояние

Смена ожидания в 074 затронула момент callback при dropNewest. Проверим удержание write, пока отправка явно не разблокирована.

Наблюдение до решения:

```json
[["drop"],["drop","send","send","write"]]
```

## Выбор

1. Проверить завершение потока при переполнении.
2. Считать запись законченной при первой ошибке переполнения.

Выбран первый вариант. Ранний callback снимает backpressure и позволяет следующему chunk обойти ожидающий.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let release;const gate=new Promise(r=>release=r);const out=[];const s=transport({...defaults,maxQueueSize:1,overflowStrategy:'dropNewest',send:async()=>{await gate;out.push('send')},onDeliveryError:()=>out.push('drop')});s.write('{}\n{}\n{}\n',()=>out.push('write'));await new Promise(setImmediate);const before=out.slice();const end=once(s,'finish');s.end();release();await end;return [before,out]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** Переполнение сообщается сразу, а write завершается после обеих принятых задач. Вариант раннего callback отклонён.
