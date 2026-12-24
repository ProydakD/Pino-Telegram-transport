# 034. Проверить длинную подпись с HTML

Ветка: `cycles/034`. Вход: `37a7a3dbab9e977a07a60a4e8ec58bdc7f015387`.

## Исходное состояние

После 033 текстовое разбиение не должно порождать дополнительные отправки медиа. Проверяем предел 1024 и закрывающий тег.

Наблюдение до решения:

```json
[1,1024,true]
```

## Выбор

1. Проверить длинную подпись с HTML.
2. Досылать остаток подписи отдельным сообщением.

Выбран первый вариант. Автодосылка меняет число запросов и правила повторной доставки.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent}=await run({splitLongMessages:true,formatMessage:()=>({method:'sendDocument',text:'<b>'+'a'.repeat(1400)+'</b>',extra:{document:'id'}})});return [sent.length,sent[0].caption.length,sent[0].caption.endsWith('...</b>')]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/media-boundaries.test.ts` — Tests  4 passed (4).

Изменения: `tests/media-boundaries.test.ts`. После изменения:

```json
[1,1024,true]
```

**Решение (проверено).** Оставили единственную отправку документа с закрытым тегом и зафиксировали это в тесте.
