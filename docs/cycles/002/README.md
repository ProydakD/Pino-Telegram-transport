# 002. Устранить повреждение символа перед многоточием

Ветка: `cycles/002`. Вход: `9ad3be3be51f2c37909e8d9cd514417a2059695a`.

## Исходное состояние

truncateText резервирует три позиции под суффикс, но срез до него ещё может оборвать пару.

Наблюдение до решения:

```json
"a�..."
```

## Выбор

1. Устранить повреждение символа перед многоточием.
2. Менять многоточие на один символ.

Выбран первый вариант. Общий safeTextEnd сохраняет прежний вид уведомлений.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Buffer.from(u.truncateText('a😀bcdef',5).text).toString()
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
"a..."
```

**Решение (исправлено).** Применили тот же расчёт границы к префиксу; незанятая позиция лучше повреждённого символа.
