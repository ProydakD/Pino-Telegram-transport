# 059. Проверить обновление и точную границу окна

Ветка: `cycles/059`. Вход: `3a4779ad3e47536b71fda2820be16c2db5ee3cf4`.

## Исходное состояние

Ранний выход в 058 опирается на порядок вставок. Пробуем повторную запись первого ключа и обратный ход тестовых часов.

Наблюдение до решения:

```json
[false,true,false]
```

## Выбор

1. Проверить обновление и точную границу окна.
2. Использовать реальные задержки в тестах.

Выбран первый вариант. Управляемые отметки позволяют проверить ровно момент истечения.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let t=0;const d=new TextMessageDeduper({windowMs:10,now:()=>t});d.remember('a');t=2;d.remember('b');t=4;d.remember('a');t=12;const a=[d.shouldSuppress('b'),d.shouldSuppress('a')];t=3;return [...a,d.shouldSuppress('a')]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/dedup-boundaries.test.ts` — Tests  3 passed (3).

Изменения: `tests/dedup-boundaries.test.ts`. После изменения:

```json
[false,true,false]
```

**Решение (проверено).** На границе старый ключ истёк, обновлённый сохранился. При откате времени кэш сбрасывается. Закрепили сценарий в Vitest.
