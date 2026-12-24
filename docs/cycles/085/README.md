# 085. Уточнить публичные типы для форматтеров

Ветка: `cycles/085`. Вход: `d825f73a33022c7860389fc03d9dd8d97a26d4c9`.

## Исходное состояние

Объекты PinoLog, цели и параметры фабрики уже определены, но не реэкспортированы через корень пакета.

Наблюдение до решения:

```json
[[false,false,false],6]
```

## Выбор

1. Уточнить публичные типы для форматтеров.
2. Предложить клиентам импорт из dist/types.

Выбран первый вариант. Корень пакета уже экспортирует типы payload. Дополняем его без нового runtime-модуля или дополнительного пути.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const d=require('node:fs').readFileSync('dist/index.d.ts','utf8');return [['PinoLog','TelegramChatTarget','MediaFormatterOptions'].map(k=>d.includes(k)),Object.keys(require('./dist')).length]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/index.ts`, `tests/package-types.cjs`. После изменения:

```json
[[true,true,true],6]
```

**Решение (добавлено).** Добавили только type-экспорты записи, цели, уровня, заголовков, пресета и параметров медиа. Число значений в runtime не изменилось.
