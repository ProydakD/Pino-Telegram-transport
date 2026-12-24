# 029. Исключить загруженные байты из автоподписи

Ветка: `cycles/029`. Вход: `2b08484096127292fb29231fee67e9f90881676e`.

## Исходное состояние

При передаче mediaBuffer весь лог сначала попадает в стандартный форматтер. Числа из массива конкурируют с полезными полями за место в подписи.

Наблюдение до решения:

```json
[true,false,500]
```

## Выбор

1. Исключить загруженные байты из автоподписи.
2. Полностью отключать Extras для вложений.

Выбран первый вариант. Убираем только носитель файла из копии записи для автоподписи, оставляя полезные атрибуты.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const p=(await run({},[{level:40,messageType:'document',mediaBuffer:Buffer.alloc(500,3),job:'marker'}])).sent[0];return [p.caption.includes('mediaBuffer'),p.caption.includes('marker'),p.document.data.length]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/media-boundaries.test.ts` — Tests  1 passed (1).

Изменения: `src/presets.ts`, `tests/media-boundaries.test.ts`. После изменения:

```json
[false,true,500]
```

**Решение (исправлено).** При построении подписи удаляем из неглубокой копии буфер и URL. Оригинальные байты и соседние поля сохраняются.
