# 048. Не допустить переполнения таймера запроса

Ветка: `cycles/048`. Вход: `aadf3f3fcccdf5946fc5fd877e2e991ef805b27c`.

## Исходное состояние

В отличие от waitForDelay, дедлайн HTTP создаётся одним setTimeout. Значение за пределом signed int32 не помещается в одну паузу.

Наблюдение до решения:

```json
[0,100,2147483647,2147483648]
```

## Выбор

1. Не допустить переполнения таймера запроса.
2. Ввести ещё один планировщик составных таймеров.

Выбран первый вариант. Для единичного запроса лучше явно отказать в невыразимой настройке, чем незаметно изменить ожидание.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [0,100,2147483647,2147483648].map(requestTimeoutMs=>{try{return normalize({requestTimeoutMs}).requestTimeoutMs}catch{return 'invalid'}})
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  13 passed (13).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
[0,100,2147483647,"invalid"]
```

**Решение (исправлено).** Отсекаем значения больше 2147483647 мс. Для нуля сохранено отключение таймера.
