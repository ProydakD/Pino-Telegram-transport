# 099. Сверить контракты двух руководств

Ветка: `cycles/099`. Вход: `f4f8cd586d1669b16722493e73498c205e0efec7`.

## Исходное состояние

В 095 исправлен текст о failOnInitError, но строка таблицы всё ещё шире реального контракта. У новых полей отличаются отступы. Сравним ключи таблиц и локальные примеры.

Наблюдение до решения:

```json
[33,true,true,[true,true]]
```

## Выбор

1. Сверить контракты двух руководств.
2. Переформатировать оба руководства целиком.

Выбран первый вариант. Проверим содержимое и исправим только затронутые строки без большого косметического diff.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const fs=require('node:fs');const docs=['ru','en'].map(lang=>fs.readFileSync('docs/configuration.'+lang+'.md','utf8'));const keys=docs.map(d=>Array.from(d.split('## ')[1].matchAll(/^\| `(\w+)`/gm),m=>m[1]));const examples=docs.map(d=>d.split('```js\n')[1].split('```')[0]);return [keys[0].length,keys[0].join()===keys[1].join(),examples[0]===examples[1],docs.map(d=>d.includes('includeErrorStack')&&d.includes('dedupMaxEntries'))]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
[33,true,true,[true,true]]
```

**Решение (документация).** Сужено описание failOnInitError и выровнены новые параметры. Сверили число и порядок полей, пример и наличие актуальных опций в обеих версиях.
