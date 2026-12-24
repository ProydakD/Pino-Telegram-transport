# 064. Проверить обход кэша для медиа

Ветка: `cycles/064`. Вход: `108f7a5a05f8bc45bb0a667d68eb908d2b7643f8`.

## Исходное состояние

Дедупликация должна действовать только на sendMessage. Вставим два фото между одинаковыми текстовыми событиями при минимальной ёмкости.

Наблюдение до решения:

```json
["text","id","id"]
```

## Выбор

1. Проверить обход кэша для медиа.
2. Дедуплицировать по имени файла.

Выбран первый вариант. Разные файлы могут иметь одинаковое имя и подпись; нельзя подавлять доставку по такому признаку.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const m={level:30,messageType:'photo',mediaUrl:'id'};const a={level:30};return (await run({dedupWindowMs:5000,dedupMaxEntries:1},[a,m,m,a])).sent.map(p=>p.photo??'text')
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** Оба фото дошли и не вытеснили текстовый ключ. Дедупликацию по имени файла отклонили.
