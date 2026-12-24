# 045. Исключить ложный успех при NaN попыток

Ветка: `cycles/045`. Вход: `3d60e86b4a10162b0e3bb554fc5256d421bf02dc`.

## Исходное состояние

Цикл retry сравнивает счётчик с retryAttempts. При NaN первая попытка может не начаться и ошибка не появится.

Наблюдение до решения:

```json
[null,null,1,2]
```

## Выбор

1. Исключить ложный успех при NaN попыток.
2. Заменять любую ошибку настройки на три попытки.

Выбран первый вариант. Лучше остановить неверную конфигурацию, чем молча терять события. Для конечных дробей оставляем прежнее округление.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [NaN,Infinity,-2,2.9].map(retryAttempts=>{try{return normalize({retryAttempts}).retryAttempts}catch{return 'invalid'}})
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  8 passed (8).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
["invalid","invalid",1,2]
```

**Решение (исправлено).** Проверяем retryAttempts до использования. Прежний минимум одна попытка сохранён.
