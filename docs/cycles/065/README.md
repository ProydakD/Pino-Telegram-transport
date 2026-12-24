# 065. Изолировать сбой форматирования одного адреса

Ветка: `cycles/065`. Вход: `15d1f865cdc0e5abecd6e4f73399e0cea28bafde`.

## Исходное состояние

buildMessage выполняется вне границы обработки ошибок текущей цели. Исключение первого форматтера останавливает всю рассылку.

Наблюдение до решения:

```json
[[],["format"]]
```

## Выбор

1. Изолировать сбой форматирования одного адреса.
2. Сначала форматировать все цели параллельно.

Выбран первый вариант. Перехват на уровне одной цели сохраняет порядок и обеспечивает доставку остальным.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent,errors}=await run({chatId:[7,8],formatMessage:({target})=>{if(target.chatId===7)throw Error('format');return {text:'ok'}}});return [sent.map(p=>p.chat_id),errors]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  2 passed (2).

Изменения: `src/index.ts`, `tests/stream-boundaries.test.ts`. После изменения:

```json
[[8],["format"]]
```

**Решение (исправлено).** Перенесли форматирование и вычисление ключа внутрь try одной цели. При ошибке зарегистрирован один отказ, следующая цель получает сообщение.
