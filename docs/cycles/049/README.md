# 049. Изолировать списки полей после настройки

Ветка: `cycles/049`. Вход: `40b63f3a1296fcb049ab477212753dc4bbbcec1c`.

## Исходное состояние

contextKeys и extraKeys передаются по ссылке. Изменение массива вызывающей стороной меняет формат уже созданного транспорта.

Наблюдение до решения:

```json
[["app","m"],["id","n"]]
```

## Выбор

1. Изолировать списки полей после настройки.
2. Заморозить исходные массивы на месте.

Выбран первый вариант. Неглубокая копия строк достаточна и не ограничивает вызывающую сторону.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const contextKeys=['app'],extraKeys=['id'];const o=normalize({contextKeys,extraKeys});contextKeys.push('m');extraKeys.push('n');return [o.contextKeys,o.extraKeys]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  14 passed (14).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
[["app"],["id"]]
```

**Решение (исправлено).** Скопировали массивы при нормализации, включая значения контекста по умолчанию. Списки разных транспортов не связаны.
