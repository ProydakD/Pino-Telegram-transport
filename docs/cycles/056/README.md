# 056. Проверить вклад вложенного времени и порядка массива

Ветка: `cycles/056`. Вход: `86c71954399aef41a1a2fd7d327378dd16752993`.

## Исходное состояние

Стабилизация из 054–055 должна исключать только верхний time, не порядок элементов и не вложенные даты.

Наблюдение до решения:

```json
3
```

## Выбор

1. Проверить вклад вложенного времени и порядка массива.
2. Исключить time на всех уровнях.

Выбран первый вариант. Вложенное время может быть предметом самого события.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent}=await run({dedupWindowMs:5000},[[1,4,[1,2]],[2,4,[1,2]],[3,5,[1,2]],[4,5,[2,1]]].map(([time,t,items])=>({level:40,time,context:{time:t,items}})));return sent.length
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** Четыре записи дали три сообщения. Исключать вложенные даты нельзя.
