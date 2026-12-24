# 043. Обрабатывать пробельный токен как отсутствующий

Ветка: `cycles/043`. Вход: `57e3edcc46920a0f0330336f9f1497d18965cbb4`.

## Исходное состояние

Строка пробелов проходит первичную проверку и создаёт действующий транспорт.

Наблюдение до решения:

```json
[null,false]
```

## Выбор

1. Обрабатывать пробельный токен как отсутствующий.
2. Запретить любые нестандартные форматы токена.

Выбран первый вариант. Для внедрённого send нужен произвольный маркер. Достаточно очистить края и проверить пустоту.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let missing;try{normalize({botToken:'  '})}catch(e){missing=e.code}return [missing,normalize({botToken:' 0:fixture '}).botToken===defaults.botToken]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/option-boundaries.test.ts` — Tests  7 passed (7).

Изменения: `src/utils.ts`, `tests/option-boundaries.test.ts`. После изменения:

```json
["MISSING_BOT_TOKEN",true]
```

**Решение (исправлено).** Восстановлен общий режим отсутствующей конфигурации для пробелов. Не вводим проверку шаблона реальных токенов.
