# 014. Проверять ширину сообщения при создании транспорта

Ветка: `cycles/014`. Вход: `ce1d1fc5eff623d5da14e3c4dee96a7cdcc8cf24`.

## Исходное состояние

normalizeOptions передаёт нецелую ширину в функции нарезки. Дробные индексы не соответствуют позициям UTF-16.

Наблюдение до решения:

```json
[null,null,-2,0,0.2,1,4096]
```

## Выбор

1. Проверять ширину сообщения при создании транспорта.
2. Молча подменять любое неверное значение на 4096.

Выбран первый вариант. Явная ошибка позволяет отличить неверную настройку от усечения в сети.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [NaN,Infinity,-2,0,0.2,1,4096].map(maxMessageLength=>{try{return normalize({maxMessageLength}).maxMessageLength}catch{return 'invalid'}})
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  5 passed (5).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
["invalid","invalid","invalid","invalid","invalid",1,4096]
```

**Решение (исправлено).** Принимаем положительные безопасные целые. Не вводим верхнее ограничение сервиса для пользовательского send.
