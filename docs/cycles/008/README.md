# 008. Исключить пустой HTML-фрагмент при малом лимите

Ветка: `cycles/008`. Вход: `c41cd5947e92625abd49347b18cacc7789b6105e`.

## Исходное состояние

При ширине 7 помещаются только открывающий и закрывающий теги. Такой фрагмент не содержит сообщения.

Наблюдение до решения:

```json
["<b></b>","..."]
```

## Выбор

1. Исключить пустой HTML-фрагмент при малом лимите.
2. Запретить все лимиты меньше 8.

Выбран первый вариант. Короткие сообщения без разметки остаются допустимыми. Исправляем только ветку переполнения.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return u.splitHtml('<b>1234&amp;5678</b>',7)
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/utils.test.ts` — Tests  13 passed (13).

Изменения: `src/utils.ts`, `tests/utils.test.ts`. После изменения:

```json
["..."]
```

**Решение (исправлено).** При переносе учитываем текст и сущности, а не только открытие тега. Невместимая разметка даёт одно усечение вместо пустого запроса перед ним.
