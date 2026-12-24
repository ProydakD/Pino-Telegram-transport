# 062. Проверить ёмкость на разных целях

Ветка: `cycles/062`. Вход: `3689690b2dff6083ca01e1a7e3f504c807284ae8`.

## Исходное состояние

Кэш один на поток. При ёмкости 1 два адреса одного события конкурируют за место.

Наблюдение до решения:

```json
[[7,8,7,8],[7,8]]
```

## Выбор

1. Проверить ёмкость на разных целях.
2. Создавать независимый кэш на каждый адрес.

Выбран первый вариант. Сравнение ёмкостей 1 и 2 показывает, какую гарантию нужно документировать.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([1,2].map(async dedupMaxEntries=>(await run({chatId:[7,8],dedupWindowMs:60000,dedupMaxEntries},[{level:30},{level:30}])).sent.map(p=>p.chat_id)))
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Предел общий для потока. Для двух целей бюджет 1 допускает повторную отправку обеим, бюджет 2 подавляет повтор. Отдельные кэши умножили бы заданную ёмкость.
