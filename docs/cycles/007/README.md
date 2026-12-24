# 007. Проверить HTML на границе вложенных тегов

Ветка: `cycles/007`. Вход: `60aea63769e97ee803a5d98a6df8ff8e7a3340cd`.

## Исходное состояние

splitHtml переносит стек открытых тегов. Простого равенства длины недостаточно для проверки порядка.

Наблюдение до решения:

```json
52
```

## Выбор

1. Проверить HTML на границе вложенных тегов.
2. Считать только число частей.

Выбран первый вариант. Сверим восстановление текста, закрытие тегов и размер каждой части.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const s='<b><i>'+'😀abc&amp;'.repeat(22)+'</i></b>';for(let n=19;n<71;n++){const a=u.splitHtml(s,n);if(a.join('').replaceAll('</i></b><b><i>','')!==s||a.some(p=>p.length>n||!p.endsWith('</i></b>'))) throw Error(String(n))}return 52
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** При достаточном бюджете для одной сущности и двух пар тегов стек сохраняется на всех 52 ширинах. Переписывать обработку вложенности не нужно.
