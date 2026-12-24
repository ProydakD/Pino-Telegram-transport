# 019. Не дублировать псевдонимы контекста в Extras

Ветка: `cycles/019`. Вход: `521cb68274cce60ca2dac59a81c50272618e6c79`.

## Исходное состояние

Ключ ctx выбирается как контекст, но одновременно проходит автоматический отбор дополнительных полей, даже при отключении Context.

Наблюдение до решения:

```json
[2,1,1]
```

## Выбор

1. Не дублировать псевдонимы контекста в Extras.
2. Удалять ключ из входного объекта.

Выбран первый вариант. Исключение в автоматическом отборе не изменяет лог. Явное включение псевдонима через extraKeys остаётся возможным.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([{}, {includeContext:false},{includeContext:false,extraKeys:['ctx']}].map(async opts=>(await run(opts,[{level:30,ctx:'MARKER'}])).text.split('MARKER').length-1))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  5 passed (5).

Изменения: `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[1,0,1]
```

**Решение (исправлено).** Добавили contextKeys в исключения автоматического сбора. Проверили видимость при явном выборе.
