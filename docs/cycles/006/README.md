# 006. Восстановить запуск проверки Unicode

Ветка: `cycles/006`. Вход: `6c986269ceae1e768b2bd8be84ae2526e3a9fb09`.

## Исходное состояние

После 005 запустили npm test -- tests/utils.test.ts: 11 из 12 прошли, ReferenceError в тесте из 003. Проверим импорт и саму функцию раздельно.

Наблюдение до решения:

```json
[false,"a..."]
```

## Выбор

1. Восстановить запуск проверки Unicode.
2. Убрать вызов truncateText из теста.

Выбран первый вариант. Потеря регрессии хуже исправления недостающего импорта.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [require('node:fs').readFileSync('tests/utils.test.ts','utf8').split('} from')[1].includes('truncateText'),u.truncateText('a😀bcdef',5).text]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/utils.test.ts` — Tests  12 passed (12).

Изменения: `tests/utils.test.ts`. После изменения:

```json
[true,"a..."]
```

**Решение (проверено).** Добавлен пропущенный импорт truncateText. Сбой касался тестового файла, не функции.
