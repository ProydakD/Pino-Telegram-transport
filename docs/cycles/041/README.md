# 041. Отфильтровать пустые идентификаторы чатов

Ветка: `cycles/041`. Вход: `bf3f81a3c827947bff44573ead9cf3f3319e7624`.

## Исходное состояние

normalizeTarget принимает пустые строки и дробные числа. Чат в объекте проверяется только на null.

Наблюдение до решения:

```json
["  ",null,3.8," @room ",-17,false]
```

## Выбор

1. Отфильтровать пустые идентификаторы чатов.
2. Завершать весь транспорт при одной ошибке адреса.

Выбран первый вариант. Уже существующий фильтр null позволяет пропускать непригодный адрес и сохранять рабочие.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return normalize({chatId:['  ',NaN,3.8,{chatId:' @room '},-17,{chatId:false}]}).targets.map(x=>x.chatId)
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  6 passed (6).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
["@room",-17]
```

**Решение (исправлено).** Одинаково обрабатываем краткую и объектную запись. Строки очищаем по краям, числовые идентификаторы проверяем на безопасное целое.
