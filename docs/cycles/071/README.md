# 071. Изолировать отказ наблюдателя доставки

Ветка: `cycles/071`. Вход: `37b90812ae801c835ab39d99b56e24e6a7f34b14`.

## Исходное состояние

handleError передаёт ошибку внешней функции. Её исключение может снова попасть в тот же обработчик и прервать рассылку.

Наблюдение до решения:

```json
[2,0,0]
```

## Выбор

1. Изолировать отказ наблюдателя доставки.
2. Считать сбой наблюдателя ошибкой отправки и повторять.

Выбран первый вариант. Наблюдатель не управляет результатом доставки. Его сбой фиксируем один раз, не вызывая повторно.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let n=0;const saved=console.error;const diagnostics=[];try{console.error=(...args)=>diagnostics.push(args.join(' '));const {sent}=await run({chatId:[7,8],onDeliveryError:()=>{if(++n===1)throw Error('observer')},formatMessage:({target})=>{if(target.chatId===7)throw Error('bad');return {text:'ok'}}});return [n,sent.length,diagnostics.length]}finally{console.error=saved}
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/index.ts`. После изменения:

```json
[1,1,1]
```

**Решение (исправлено).** Оградили синхронные исключения и отклонённые промисы обработчика. В stderr выводим постоянную диагностику без содержимого события.
