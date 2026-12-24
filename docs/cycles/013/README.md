# 013. Ограничить поиск конца HTML-сущности

Ветка: `cycles/013`. Вход: `b97535efdf4d68878cc68645ad7044c46f5998cc`.

## Исходное состояние

Проверка лимита 32 идёт уже после поиска точки с запятой во всей оставшейся строке.

Наблюдение до решения:

```json
[true,"&#123;",18]
```

## Выбор

1. Ограничить поиск конца HTML-сущности.
2. Убрать поддержку числовых сущностей.

Выбран первый вариант. Просмотр ограниченного окна оставляет текущий набор распознаваемых сущностей.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const s='&'.repeat(32000)+'&#123;'; const t=performance.now(); const a=u.splitHtml(s,128);return [a.join('')===s,a.at(-1),Math.round(performance.now()-t)]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
[true,"&#123;",7]
```

**Решение (оптимизация).** readHtmlEntityToken рассматривает не более 32 позиций. В опыте сверяли исходную строку, последний фрагмент и время в мс.
