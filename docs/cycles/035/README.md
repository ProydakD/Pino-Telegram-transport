# 035. Объединить преобразования бинарных вложений

Ветка: `cycles/035`. Вход: `027bc4249f086cc16f4fcd579024ba2cadf8b928`.

## Исходное состояние

В index и presets продублированы распознавание Buffer, ArrayBuffer, Uint8Array и обёрток с data. Пробуем одинаковые байты через оба входа.

Наблюдение до решения:

```json
[[1,2,255,"photo.jpg","image/jpeg"],[1,2,255,"photo.jpg","image/jpeg"]]
```

## Выбор

1. Объединить преобразования бинарных вложений.
2. Добавить проверки независимо в два места.

Выбран первый вариант. Общий модуль не даёт правилам чтения байтов разойтись при последующих исправлениях.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const a=(await run({},[{level:30,messageType:'photo',mediaBuffer:Buffer.from([1,2,255])}])).sent[0]; const b=(await run({formatMessage:()=>({text:'ok',method:'sendPhoto',extra:{photo:Uint8Array.from([1,2,255])}})})).sent[0];return [a.photo,b.photo].map(f=>[...f.data,f.filename,f.contentType])
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/media.ts`, `src/index.ts`, `src/presets.ts`. После изменения:

```json
[[1,2,255,"photo.jpg","image/jpeg"],[1,2,255,"photo.jpg","image/jpeg"]]
```

**Решение (упрощено).** Вынесли normalizeBinaryFile в media.ts. Проверяем обёртку и двоичное значение без приведения неизвестного объекта к TelegramInputFile.
