# 044. Не отправлять записи без уровня в silent

Ветка: `cycles/044`. Вход: `f0683860385f3b775c94c28861b7829399054b38`.

## Исходное состояние

В shouldProcessLog отсутствие уровня пропускает запись мимо любого порога, включая silent. Аналогичная ветка есть для target.

Наблюдение до решения:

```json
[1,3,2]
```

## Выбор

1. Не отправлять записи без уровня в silent.
2. Отбрасывать вообще все сообщения без уровня.

Выбран первый вариант. Сохраняем совместимость обычных порогов. Только явный silent исключает все записи.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const count=async options=>(await run(options,[{msg:'missing'},{level:60}])).sent.length;return [await count({minLevel:'silent'}),await count({chatId:[{chatId:3,minLevel:'silent'},7]}),await count({minLevel:'warn'})]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/stream-boundaries.test.ts` — Tests  1 passed (1).

Изменения: `src/index.ts`, `tests/stream-boundaries.test.ts`. После изменения:

```json
[0,2,2]
```

**Решение (исправлено).** Глобальный и локальный silent проверяются до обработки отсутствующего уровня. Маршрут обычных записей не меняется.
