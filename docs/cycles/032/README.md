# 032. Упростить выбор источника подписи

Ветка: `cycles/032`. Вход: `1e21eac15518fc5ace7167a15964fcc9d7e73bd0`.

## Исходное состояние

После 031 две ветки формируют один и тот же результат для разных источников текста.

Наблюдение до решения:

```json
[["id","ABCDE..."],["id","ABCDE..."]]
```

## Выбор

1. Упростить выбор источника подписи.
2. Оставить отдельные сборки payload.

Выбран первый вариант. Явный и вычисленный текст должны проходить один и тот же лимит.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all(['photo','document'].map(async messageType=>{const p=(await run({formatMessage:createMediaFormatter({captionMaxLength:8})},[{level:30,messageType,caption:'ABCDEFGHIJ',mediaUrl:'id'}])).sent[0];return [p[messageType],p.caption]}))
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/presets.ts`. После изменения:

```json
[["id","ABCDE..."],["id","ABCDE..."]]
```

**Решение (упрощено).** Собираем единственный результат после выбора строки. При отсутствующем вложении оставляем текстовый fallback.
