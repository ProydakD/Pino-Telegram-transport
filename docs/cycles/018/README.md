# 018. Сохранить ложные и нулевые значения контекста

Ветка: `cycles/018`. Вход: `1166a576681132cea4474c64b29af6e255fdace6`.

## Исходное состояние

Оба форматтера проверяют контекст по истинности. Это смешивает отсутствие с 0 и false.

Наблюдение до решения:

```json
[false,false,false,false]
```

## Выбор

1. Сохранить ложные и нулевые значения контекста.
2. Показывать только объекты.

Выбран первый вариант. Тип context допускает примитивы; сохраняем старый пропуск null.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([0,false,'',null].map(async context=>(await run({},[{level:30,context}])).text.includes('Context:')))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  4 passed (4).

Изменения: `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[true,true,true,false]
```

**Решение (исправлено).** В обоих пресетах исключаем только null и undefined. Добавили проверку вывода false и 0.
