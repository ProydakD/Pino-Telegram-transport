# 060. Ограничить число ключей дедупликации

Ветка: `cycles/060`. Вход: `39f8355134d9352eb662c6af42f329e1c7306c47`.

## Исходное состояние

При большом окне даже быстрый кэш 058 хранит все уникальные записи. Оценим поведение при бюджете два ключа.

Наблюдение до решения:

```json
["a","b","c"]
```

## Выбор

1. Ограничить число ключей дедупликации.
2. Принудительно уменьшить окно времени для всех.

Выбран первый вариант. Опциональный dedupMaxEntries позволяет ограничить количество без изменения дефолта.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent}=await run({dedupWindowMs:60000,dedupMaxEntries:2},['a','b','a','c','b','a'].map(msg=>({level:30,msg})));return sent.map(p=>p.text.match(/<b>(.)<\/b>/)[1])
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/dedup-boundaries.test.ts` — Tests  4 passed (4).

Изменения: `src/types.ts`, `src/utils.ts`, `src/index.ts`, `src/text-message-deduper.ts`, `tests/dedup-boundaries.test.ts`. После изменения:

```json
["a","b","c","a"]
```

**Решение (добавлено).** Введён dedupMaxEntries: после очистки истёкших ключей вытесняется самый давно доставленный. Подавление повтора не продлевает запись. По умолчанию ограничения числа ключей нет.
