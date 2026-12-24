# 026. Различать нулевой и отсутствующий уровень

Ветка: `cycles/026`. Вход: `6e7ffa4d3c28aff5a6ce5a0f848da8307cb1ef12`.

## Исходное состояние

resolveLevel проверяет истинность. Пользовательский числовой уровень 0 при этом получает метку INFO.

Наблюдение до решения:

```json
["ℹ️ INFO","ℹ️ INFO","LEVEL 35"]
```

## Выбор

1. Различать нулевой и отсутствующий уровень.
2. Сопоставить 0 с TRACE.

Выбран первый вариант. Покажем реальный номер нестандартного уровня, сохраняя INFO для отсутствующего.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return (await run({},[{level:0},{},{level:35}])).sent.map(p=>p.text.split(' —')[0])
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  10 passed (10).

Изменения: `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
["LEVEL 0","ℹ️ INFO","LEVEL 35"]
```

**Решение (исправлено).** Обозначение LEVEL 0 согласовано с другими нестандартными уровнями. Только отсутствующий или нечисловой уровень получает INFO.
