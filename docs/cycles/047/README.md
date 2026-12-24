# 047. Проверить независимость лимита прокси

Ветка: `cycles/047`. Вход: `1097bc4402576346a5149a180bd88bbc77b5ed73`.

## Исходное состояние

После унификации проверок retryInitialDelay может быть больше заданного retryMaxDelay. Важно не увеличить предел подсказок прокси.

Наблюдение до решения:

```json
[[300,0],[300,20],[900,900]]
```

## Выбор

1. Проверить независимость лимита прокси.
2. Оставить один нормализованный лимит на все случаи.

Выбран первый вариант. Сравним две величины при нулевом и малом порогах.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [0,20,900].map(retryMaxDelay=>{const o=normalize({retryInitialDelay:300,retryMaxDelay});return [o.retryMaxDelay,o.proxyRetryAfterLimit]})
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** Общий предел повысил бы 0 и 20 до 300 мс. Раздельные правила остаются.
