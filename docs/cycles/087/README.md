# 087. Пропускать пробельные строки без ложных ошибок

Ветка: `cycles/087`. Вход: `a60a90088ebc03e9c36dba3af3134188f3c3171e`.

## Исходное состояние

Пустые строки уже пропускаются, а строки только с табуляцией попадают в JSON.parse и порождают диагностику 067.

Наблюдение до решения:

```json
[3,1]
```

## Выбор

1. Пропускать пробельные строки без ложных ошибок.
2. Обрезать каждое сообщение целиком.

Выбран первый вариант. Проверяем только факт наличия непробельного символа; запись целиком не копируем.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const saved=console.error;let n=0;try{console.error=()=>n++;const {sent}=await run({},'   \r\n\t\n{}\ninvalid\n');return [n,sent.length]}finally{console.error=saved}
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  9 passed (9).

Изменения: `src/index.ts`, `tests/stream-boundaries.test.ts`. После изменения:

```json
[1,1]
```

**Решение (исправлено).** Пропускаем только пустые и пробельные строки. Для действительно ошибочной записи тест проверяет одну диагностику без исходного текста.
