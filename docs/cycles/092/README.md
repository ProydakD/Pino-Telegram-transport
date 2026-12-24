# 092. Объяснить общий бюджет дедупликации

Ветка: `cycles/092`. Вход: `b85bced98baa52424521fe61a7ffbdad8419e688`.

## Исходное состояние

Опыт 062 показал, что две цели помещаются не в любой бюджет. Уточним правило на трёх адресах.

Наблюдение до решения:

```json
[6,3]
```

## Выбор

1. Объяснить общий бюджет дедупликации.
2. Рекомендовать одну фиксированную ёмкость для всех.

Выбран первый вариант. Граница зависит от числа уникальных событий и целей. Универсального значения нет.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([2,3].map(async dedupMaxEntries=>(await run({chatId:[1,2,3],dedupWindowMs:5000,dedupMaxEntries},[{level:30},{level:30}])).sent.length))
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
[6,3]
```

**Решение (документация).** Описали вытеснение по доставке и привели пример расчёта ёмкости для нескольких целей. Бюджет ограничивает число ключей, не байты.
