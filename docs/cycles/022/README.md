# 022. Унифицировать обработку ошибок в форматтерах

Ветка: `cycles/022`. Вход: `eab6b74641564804fe4776a2b0c1f339cc65cf4f`.

## Исходное состояние

Две функции собирают одинаковые message и stack. Если err строковый, обе функции выводят пустой объект.

Наблюдение до решения:

```json
[false,false]
```

## Выбор

1. Унифицировать обработку ошибок в форматтерах.
2. Печатать все дополнительные поля ошибки.

Выбран первый вариант. Сохраняем ограниченный состав, но превращаем строку в message и применяем одинаковое маскирование.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all(['verbose','compact'].map(async formatPreset=>(await run({formatPreset},[{level:50,err:'broken <item>'}])).text.includes('broken &lt;item&gt;')))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  7 passed (7).

Изменения: `src/types.ts`, `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[true,true]
```

**Решение (исправлено).** Вынесли выбор полей в extractError. Строковые ошибки видны, произвольные дополнительные поля не выводятся. Тип записи расширен для строк.
