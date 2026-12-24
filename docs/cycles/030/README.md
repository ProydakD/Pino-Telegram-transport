# 030. Проверить приоритет URL при двух источниках

Ветка: `cycles/030`. Вход: `3d81be466856cabcb85844c2f4e5fc30d07bce39`.

## Исходное состояние

В 029 удалены два поля только из текста. Надо убедиться, что выбор физического вложения не поменялся.

Наблюдение до решения:

```json
["example-id",false,true]
```

## Выбор

1. Проверить приоритет URL при двух источниках.
2. Приоритет локальному файлу даже при наличии URL.

Выбран первый вариант. URL уже передаётся без повторной отправки бинарных данных.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const p=(await run({},[{level:40,messageType:'photo',mediaBuffer:Buffer.from('binary'),mediaUrl:'  example-id  ',job:45}])).sent[0];return [p.photo,p.caption.includes('example-id'),p.caption.includes('job')]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Вложением остаётся строковый идентификатор без пробелов. Автоподпись не дублирует его и сохраняет job.
