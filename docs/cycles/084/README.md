# 084. Зафиксировать типы новых параметров в проверке потребителя

Ветка: `cycles/084`. Вход: `9218e890a904fb66a97fcac98b34acb84d3ee943`.

## Исходное состояние

Проверка ES5 из 023 покрывает только прежние параметры. Собранные типы должны работать как с новыми настройками, так и с неизменённым legacyInput.

Наблюдение до решения:

```json
[[true,false],[true,false],[true,false]]
```

## Выбор

1. Зафиксировать типы новых параметров в проверке потребителя.
2. Проверять только исходники через typecheck.

Выбран первый вариант. Потребитель импортирует опубликованные декларации, а не исходный tsconfig.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const fs=require('node:fs');const types=fs.readFileSync('dist/types.d.ts','utf8');const fixture=fs.readFileSync('tests/package-types.cjs','utf8');return ['includeTimestamp','includeErrorStack','dedupMaxEntries'].map(k=>[types.includes(k),fixture.includes(k)])
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `tests/package-types.cjs`. После изменения:

```json
[[true,true],[true,true],[true,true]]
```

**Решение (проверено).** Добавили создание транспорта с тремя новыми опциями в потребительский пример. Старый объект настроек сохраняется в неизменном виде.
