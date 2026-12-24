# 057. Измерить обход кэша уникальных событий

Ветка: `cycles/057`. Вход: `cf223e3e9766e2c4f8fa46fa14940eca2000061e`.

## Исходное состояние

При каждой доставке вызываются shouldSuppress и remember. Оба обходят весь Map, даже если ни одна запись не истекла.

Наблюдение до решения:

```json
[[500,14,true],[2000,76,true],[4000,281,true]]
```

## Выбор

1. Измерить обход кэша уникальных событий.
2. Оценить только частые повторы одного ключа.

Выбран первый вариант. Серия уникальных ключей показывает зависимость стоимости от заполнения окна.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [500,2000,4000].map(n=>{const d=new TextMessageDeduper({windowMs:60000,now:()=>1});const t=performance.now();for(let i=0;i<n;i++){const k='k'+i;if(!d.shouldSuppress(k))d.remember(k)}return [n,Math.round(performance.now()-t),d.shouldSuppress('k0')]})
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Замерили по одному проходу для трёх размеров (число ключей, мс, доступность первого). Код полного обхода даёт основание проверить ранний выход.
