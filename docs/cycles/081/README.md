# 081. Дать возможность скрывать стек ошибки

Ветка: `cycles/081`. Вход: `2ea14378f3318bec54c09448ced3395b51239cb5`.

## Исходное состояние

Длинный stack вытесняет Extras из уведомления. Проверим, останется ли идентификатор задачи при лимите 200.

Наблюдение до решения:

```json
[true,true,false]
```

## Выбор

1. Дать возможность скрывать стек ошибки.
2. Отключать блок Error полностью.

Выбран первый вариант. Отдельный флаг сохраняет саму причину ошибки и не требует пользовательского форматтера.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {text}=await run({maxMessageLength:200,includeErrorStack:false,includeTimestamp:false},[{level:50,msg:'oops',err:{message:'failure',stack:'TRACE'.repeat(100)},job:'marker'}]);return ['failure','TRACE','marker'].map(v=>text.includes(v))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  14 passed (14).

Изменения: `src/types.ts`, `src/utils.ts`, `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[true,false,true]
```

**Решение (добавлено).** Опция includeErrorStack: false исключает только stack в обоих встроенных форматтерах. По умолчанию стек остаётся.
