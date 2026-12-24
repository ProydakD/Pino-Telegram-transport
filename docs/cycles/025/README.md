# 025. Обработать нестандартный тип msg без потери записи

Ветка: `cycles/025`. Вход: `2e0e6a2e62f6c32b7eb2979fec500c2afbc3819d`.

## Исходное состояние

sanitizeMessage ожидает строку, но через поток приходят и числовые сообщения. Объект не стоит раскрывать автоматически.

Наблюдение до решения:

```json
[[],1]
```

## Выбор

1. Обработать нестандартный тип msg без потери записи.
2. Печатать JSON всего msg в заголовке.

Выбран первый вариант. Примитивы преобразуем в строку, а объект заменим существующей пометкой об отсутствии текста.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent,errors}=await run({},[{level:30,msg:0},{level:30,msg:false},{level:30,msg:{token:'MARKER'}}]);return [sent.map(p=>p.text.split('\n')[0]),errors.length]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  9 passed (9).

Изменения: `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[["ℹ️ INFO — <b>0</b>","ℹ️ INFO — <b>false</b>","ℹ️ INFO — <b>Message is missing</b>"],0]
```

**Решение (исправлено).** Число и boolean теперь попадают в заголовок; сложные значения не сериализуем.
