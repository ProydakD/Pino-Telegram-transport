# 055. Получить детерминированный порядок имён полей

Ветка: `cycles/055`. Вход: `0291d4699b48b77c12e1373a0fd006a9a2949e3b`.

## Исходное состояние

localeCompare может считать две разные последовательности Unicode равными. При обратном порядке вставки стабильная сортировка сохраняет разницу.

Наблюдение до решения:

```json
3
```

## Выбор

1. Получить детерминированный порядок имён полей.
2. Нормализовать сами ключи и значения в NFC.

Выбран первый вариант. Имена JSON различаются по точным символам. Сортируем, не изменяя их и не объединяя значения.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const a='é',b='e\u0301';const {sent}=await run({dedupWindowMs:5000},[{level:40,[a]:1,[b]:2},{level:40,[b]:2,[a]:1},{level:40,[b]:1,[a]:2}]);return sent.length
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/text-message-deduper.ts`. После изменения:

```json
2
```

**Решение (исправлено).** Заменили localeCompare на порядковое сравнение ключей. Два порядка одного объекта дают одно событие, перестановка значений — другое.
