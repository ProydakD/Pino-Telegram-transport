# 061. Проверить отказ при недопустимой ёмкости

Ветка: `cycles/061`. Вход: `fab4ecd2bbfa9cf8eb300e46e468a85a218a0810`.

## Исходное состояние

В 060 добавился необязательный предел. Нулевая ёмкость может ошибочно выглядеть как отключение окна.

Наблюдение до решения:

```json
[false,false,false,false,false,true,true]
```

## Выбор

1. Проверить отказ при недопустимой ёмкости.
2. Определить 0 как псевдоним выключенного окна.

Выбран первый вариант. Для отключения уже есть dedupWindowMs: 0. Второе правило усложнит сочетание параметров.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [0,-1,1.3,NaN,Infinity,1,undefined].map(dedupMaxEntries=>{try{normalize({dedupMaxEntries});return true}catch{return false}})
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  19 passed (19).

Изменения: `tests/option-boundaries.test.ts`. После изменения:

```json
[false,false,false,false,false,true,true]
```

**Решение (проверено).** Закрепили отказ для неположительных, дробных и нечисловых размеров. Отсутствие настройки валидно.
