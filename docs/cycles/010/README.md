# 010. Разбивать HTML без промежуточного массива

Ветка: `cycles/010`. Вход: `51525b569ed6ed1459ca6b888eab54374f342d53`.

## Исходное состояние

После 009 разбиение всё ещё копит все токены. Для переноса достаточно текущего токена и позиции в оригинале.

Наблюдение до решения:

```json
[true,true,["..."]]
```

## Выбор

1. Разбивать HTML без промежуточного массива.
2. Хранить массив до конца обработки.

Выбран первый вариант. Потоковый проход оставляет в памяти части и открытые теги, не отдельный объект на каждый символ.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const s='<pre>'+'a&amp;😀'.repeat(5000)+'</pre>';const parts=u.splitHtml(s,64); return [parts.every(p=>p.length<=64),parts.join('').replaceAll('</pre><pre>','')===s, u.splitHtml('<b>abcdefg</b>',7)]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
[true,true,["..."]]
```

**Решение (оптимизация).** Вместо индекса массива храним смещение в строке. Перенос повторяет проверку текущего токена с восстановленными тегами.
