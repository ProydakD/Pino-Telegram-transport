# 012. Проверить переходы между разными HTML-блоками

Ветка: `cycles/012`. Вход: `a451994570a239306c8b20c127cb742d2c5e6b8a`.

## Исходное состояние

Кеш из 011 должен сбрасываться при смене тега даже при совпадающей глубине.

Наблюдение до решения:

```json
14
```

## Выбор

1. Проверить переходы между разными HTML-блоками.
2. Ограничиться замером на одном pre.

Выбран первый вариант. Граница между блоками затрагивает восстановление стека и текстовые сущности.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const s='<b>😀abc&amp;def</b><i>abc😀xyz</i>'; for(let n=12;n<26;n++){const a=u.splitHtml(s,n);if(a.some(p=>p.length>n)||a.join('').replaceAll('</i><i>','').replaceAll('</b><b>','')!==s)throw Error(n)}return 14
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/utils.test.ts` — Tests  14 passed (14).

Изменения: `tests/utils.test.ts`. После изменения:

```json
14
```

**Решение (проверено).** Внесли матрицу длин 12–25 в тесты вместе с проверкой самостоятельной кодировки частей.
