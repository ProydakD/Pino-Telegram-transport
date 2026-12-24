# 001. Сохранить пары UTF-16 при разбиении

Ветка: `cycles/001`. Вход: `03b2fd01ab584189402455d19cfd4f152b96f6f2`.

## Исходное состояние

splitText нарезает строку по индексам UTF-16. Проверяем части после отдельного кодирования в UTF-8.

Наблюдение до решения:

```json
["a�","�b","c"]
```

## Выбор

1. Сохранить пары UTF-16 при разбиении.
2. Перейти на подсчёт всей длины по кодовым точкам.

Выбран первый вариант. Один сдвиг границы сохраняет прежний бюджет и не требует копирования всей строки.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return u.splitText('a😀bc',2).map(p=>Buffer.from(p).toString())
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
["a","😀","bc"]
```

**Решение (исправлено).** В splitText смещаем границу перед суррогатной парой; если часть начинается с пары, сохраняем её целиком.
