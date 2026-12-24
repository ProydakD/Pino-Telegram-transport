# 088. Закрепить побайтовое декодирование после перехода на генератор

Ветка: `cycles/088`. Вход: `0da530784f9eea67bec222d1fee7970a4dfb76db`.

## Исходное состояние

Проверка 068 предшествовала смене extractLines. Теперь проверим работу в block и со смешанными границами чанков.

Наблюдение до решения:

```json
["я😀","尾"]
```

## Выбор

1. Закрепить побайтовое декодирование после перехода на генератор.
2. Полагаться на отправку одной записью.

Выбран первый вариант. UTF-8 может разрываться в середине байтовой последовательности. Нужно проверить и end, и разделитель CRLF.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const out=[];const s=transport({...defaults,overflowStrategy:'block',formatMessage:({log})=>({text:log.msg}),send:async p=>{out.push(p.text)}});const done=once(s,'finish');for(const byte of Buffer.from('{"msg":"я😀"}\r\n{"msg":"尾"}'))s.write(Buffer.from([byte]));s.end();await done;return out
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  10 passed (10).

Изменения: `tests/stream-boundaries.test.ts`. После изменения:

```json
["я😀","尾"]
```

**Решение (проверено).** Перенесли побайтовую проверку в тесты транспорта для новой схемы выдачи строк.
