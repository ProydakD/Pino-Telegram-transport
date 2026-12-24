# 038. Сохранить имя для обёртки без метаданных

Ветка: `cycles/038`. Вход: `b1a75508528e533b930b76c6b60971a5fec575fe`.

## Исходное состояние

Обёртка с data без filename и contentType теряет значения mediaFilename и mediaContentType в записи.

Наблюдение до решения:

```json
[[null,null],["own.txt","text/plain"]]
```

## Выбор

1. Сохранить имя для обёртки без метаданных.
2. Всегда заменять метаданные обёртки настройками лога.

Выбран первый вариант. Сначала берём явные непустые значения файла, затем параметры записи или стандартные значения.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent}=await run({},[{}, {filename:'own.txt',contentType:'text/plain'}].map(meta=>({level:30,messageType:'document',mediaFilename:'log.csv',mediaContentType:'text/csv',mediaBuffer:{data:Buffer.from('x'),...meta}})));return sent.map(p=>[p.document.filename,p.document.contentType])
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/media-boundaries.test.ts` — Tests  6 passed (6).

Изменения: `src/media.ts`, `tests/media-boundaries.test.ts`. После изменения:

```json
[["log.csv","text/csv"],["own.txt","text/plain"]]
```

**Решение (исправлено).** Для обёрток без собственных метаданных применяем переданные значения по умолчанию. Явные метаданные файла выигрывают. После несовпадения с переносом строки в скрипте уточнили якорь до правок.
