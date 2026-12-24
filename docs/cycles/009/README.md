# 009. Разобрать HTML для усечения лениво

Ветка: `cycles/009`. Вход: `c362fd36fd2f9d999a0fb8915eb8650c7ceda1b8`.

## Исходное состояние

truncateHtml строит массив токенов для всего лога даже при коротком лимите. Проверим результат на длинном хвосте.

Наблюдение до решения:

```json
["<b>aaaaaaaaaa...</b>",14.93]
```

## Выбор

1. Разобрать HTML для усечения лениво.
2. Кешировать токены между вызовами.

Выбран первый вариант. Генератор прекращает чтение после достижения лимита, не удерживая содержимое между логами.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const s='<b>'+'a'.repeat(200000)+'</b>'; const t=performance.now();const v=u.truncateHtml(s,20);return [v.text,Math.round((performance.now()-t)*100)/100]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
["<b>aaaaaaaaaa...</b>",0.45]
```

**Решение (оптимизация).** tokenizeHtml стал генератором. Для усечения не нужен полный массив. Вторая величина — единичный замер в мс, не гарантия ускорения. Для splitHtml пока материализуем массив.
