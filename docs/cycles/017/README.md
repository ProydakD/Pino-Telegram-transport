# 017. Соблюдать пустой список Extras

Ветка: `cycles/017`. Вход: `dcce825f32075a882389ab87d7631706bef1572a`.

## Исходное состояние

После фильтрации extraKeys пустой набор переключает extractExtras на сбор всех полей.

Наблюдение до решения:

```json
[true,true,true]
```

## Выбор

1. Соблюдать пустой список Extras.
2. Отклонять конфигурацию с пустым массивом.

Выбран первый вариант. Пустое множество естественно разрешает ноль полей. При отсутствии опции оставляем автоматический сбор.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([[],['time','msg'],undefined].map(async extraKeys=>(await run({extraKeys},[{level:30,other:123}])).text.includes('other')))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  2 passed (2).

Изменения: `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[false,false,true]
```

**Решение (исправлено).** Ветку явного списка выбираем по наличию массива, а не числу его незарезервированных элементов.
