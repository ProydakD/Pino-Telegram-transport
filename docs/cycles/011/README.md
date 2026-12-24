# 011. Избежать повторной сборки закрывающих тегов

Ветка: `cycles/011`. Вход: `0e86e79d5103c1b17507aa02f71c67471a571863`.

## Исходное состояние

Внутри длинного pre стек не меняется между символами, но buildClosingTags вызывается при каждом шаге.

Наблюдение до решения:

```json
[true,185,32]
```

## Выбор

1. Избежать повторной сборки закрывающих тегов.
2. Создавать токены целыми словами.

Выбран первый вариант. Кеширование одной строки на проход не меняет точку переноса и не требует словаря.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const s='<pre><code>'+'Пример'.repeat(15000)+'</code></pre>';const t=performance.now();const a=u.splitHtml(s,512);return [a.join('').replaceAll('</code></pre><pre><code>','')===s, a.length, Math.round(performance.now()-t)]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
[true,185,16]
```

**Решение (оптимизация).** В splitHtml строка закрытия пересобирается только при смене стека. Сравнение: восстановление текста, количество частей, время в мс.
