# 042. Сохранить разделение тем при нормализации

Ветка: `cycles/042`. Вход: `c95c92b03dc5e3c5f376789cca23c275c0cb4c82`.

## Исходное состояние

Изменённый normalizeTarget собирает оба варианта адреса общей веткой. Проверяем приоритет собственной темы над глобальной.

Наблюдение до решения:

```json
[[7,11,0],[7,29,0],["7",11,40]]
```

## Выбор

1. Сохранить разделение тем при нормализации.
2. Схлопывать адреса с одинаковым chatId.

Выбран первый вариант. У одного чата может быть несколько разных тем; потеря второй меняет доставку.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return normalize({threadId:11,chatId:[7,{chatId:7,threadId:'29'},{chatId:' 7 ',minLevel:'warn'}]}).targets.map(t=>[t.chatId,t.threadId,t.minLevel??0])
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** У трёх адресов остались собственные сочетания темы и уровня. Слияние по одному chatId отклонено.
