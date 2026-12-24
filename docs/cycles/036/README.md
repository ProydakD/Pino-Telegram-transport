# 036. Избежать тихого искажения некорректных байтов

Ветка: `cycles/036`. Вход: `0f0bff1daa41789fb9b4dbe8a7f41427738443dc`.

## Исходное состояние

Uint8Array.from приводит дробные числа и значения вне диапазона. Это превращает повреждённое вложение в другой файл.

Наблюдение до решения:

```json
[[0,255],[0],[255],[3],[4]]
```

## Выбор

1. Избежать тихого искажения некорректных байтов.
2. Округлять и обрезать каждое значение.

Выбран первый вариант. Неверное представление не должно выглядеть как удачно прочитанный файл. Для пресета уже существует текстовый fallback.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const a=await run({},[[0,255],[256],[-1],[3.5],['4']].map(data=>({level:30,messageType:'photo',mediaBuffer:{type:'Buffer',data}})));return a.sent.map(p=>p.photo?[...p.photo.data]:'text')
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/media-boundaries.test.ts` — Tests  5 passed (5).

Изменения: `src/media.ts`, `tests/media-boundaries.test.ts`. После изменения:

```json
[[0,255],"text","text","text","text"]
```

**Решение (исправлено).** Проверяем целочисленный диапазон 0–255 перед преобразованием JSON-буфера. Не включаем массив в текст при отказе.
