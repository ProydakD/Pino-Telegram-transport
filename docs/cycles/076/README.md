# 076. Заменить активный опрос в flush на уведомления

Ветка: `cycles/076`. Вход: `0288a70f95a7333bb33bd0df62429a18b8203a04`.

## Исходное состояние

waitForTransportIdle планирует setImmediate на каждом обороте до завершения send. Считаем вызовы за пять оборотов на заблокированной отправке.

Наблюдение до решения:

```json
[6,0,1]
```

## Выбор

1. Заменить активный опрос в flush на уведомления.
2. Увеличить интервал опроса.

Выбран первый вариант. Теперь consumeChunk всегда ждёт очередь. Достаточно оповещать flush по окончании write, final или destroy.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const tick=global.setImmediate;let release,calls=0,finished=0;const gate=new Promise(r=>release=r);const s=transport({...defaults,send:async()=>gate});s.write('{}\n');try{global.setImmediate=(...args)=>{calls++;return tick(...args)};const f=new Promise(r=>s.flush(()=>{finished++;r()}));for(let i=0;i<5;i++)await new Promise(r=>tick(r));const early=finished;release();await f;s.end();return [calls,early,finished]}finally{global.setImmediate=tick}
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/index.ts`. После изменения:

```json
[0,0,1]
```

**Решение (оптимизация).** Общий обработчик write/final уведомляет ожидающих по завершении. Нет фонового опроса, повторного callback из catch или преждевременного flush.
