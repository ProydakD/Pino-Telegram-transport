# 066. Отличать объект лога от произвольного JSON

Ветка: `cycles/066`. Вход: `706a6103b3edb954083d40c8f405ea34704b1041`.

## Исходное состояние

parseLog приводит любое корректное JSON-значение к PinoLog, включая массивы и строки.

Наблюдение до решения:

```json
5
```

## Выбор

1. Отличать объект лога от произвольного JSON.
2. Отправлять любой скаляр как msg.

Выбран первый вариант. Контракт NDJSON ожидает записи-объекты; не создаём фиктивные уведомления.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return (await run({},[true,12,'text',[],null,{level:40,msg:'useful'}])).sent.length
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  3 passed (3).

Изменения: `src/index.ts`, `tests/stream-boundaries.test.ts`. После изменения:

```json
1
```

**Решение (исправлено).** После разбора проверяем непустой объект, исключая массивы. Удалили недостижимый путь для нестрокового входа parseLog.
