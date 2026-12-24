# 023. Сохранить старый тип err для потребителей

Ветка: `cycles/023`. Вход: `4c4aabe322861e3a7e114fed8a4f61c114e1b39a`.

## Исходное состояние

В 022 добавили string в публичный тип. Тогда доступ к log.err?.message потребует сужения в существующих форматтерах.

Наблюдение до решения:

```json
[true,true]
```

## Выбор

1. Сохранить старый тип err для потребителей.
2. Оставить расширенный union и требовать правки клиентов.

Выбран первый вариант. Строку можно обработать внутри форматтера, не меняя декларации PinoLog.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const d=require('node:fs').readFileSync('dist/types.d.ts','utf8');return [d.includes('err?: string |'),(await run({},[{level:40,err:'note'}])).text.includes('note')]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/types.ts`, `tests/package-types.cjs`. После изменения:

```json
[false,true]
```

**Решение (частично отменено).** Отменена только правка типа из 022. В тест потребителя внесён доступ к message. Поддержка строковых ошибок в рантайме сохранена.
