# 028. Добавить отключение времени во встроенных форматтерах

Ветка: `cycles/028`. Вход: `2f512478d730127eb8df4163cad28b4cdc90845b`.

## Исходное состояние

Оба пресета принудительно добавляют время, даже если его нет в записи. Для короткого сообщения оно занимает значительную часть бюджета.

Наблюдение до решения:

```json
["ℹ️ INFO 1970-01-01T00:00:00.000Z ok","ℹ️ INFO — <b>ok</b>\n<b>Time:</b> 1970-01-01T00:00:00.000Z"]
```

## Выбор

1. Добавить отключение времени во встроенных форматтерах.
2. Обязать клиентов писать полный formatMessage.

Выбран первый вариант. Необязательная настройка сохраняет поведение существующих конфигураций и не затрагивает собственные форматтеры.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all(['compact','verbose'].map(async formatPreset=>(await run({formatPreset,includeTimestamp:false})).text))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  12 passed (12).

Изменения: `src/types.ts`, `src/utils.ts`, `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
["ℹ️ INFO ok","ℹ️ INFO — <b>ok</b>"]
```

**Решение (добавлено).** includeTimestamp: false убирает время и разделитель в обоих пресетах. В нормализованных опциях свойство необязательное для совместимости.
