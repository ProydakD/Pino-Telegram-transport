# 021. Сохранить вложенное маскирование в массивах

Ветка: `cycles/021`. Вход: `23a1f1e5b9b9f2ff449855bf9fffd7f7cf12e0f1`.

## Исходное состояние

После изменения корневого контекста проверим сочетание регистра, массивов, отсутствующего ключа и альтернативного пресета.

Наблюдение до решения:

```json
[[false,2,true],[false,2,true]]
```

## Выбор

1. Сохранить вложенное маскирование в массивах.
2. Сменить правила регистра на точное совпадение.

Выбран первый вариант. Сравнение двух вариантов выявляет расхождения при одном и том же источнике.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all(['compact','verbose'].map(async formatPreset=>{const {text}=await run({formatPreset,contextKeys:['absent','ctx']},[{level:30,ctx:[{TOKEN:'MARKER',ok:true}],more:[{Password:'MARKER'}]}]);return [text.includes('MARKER'),text.split('[REDACTED]').length-1,text.includes('true')]}))
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Оба пресета скрывают два значения и сохраняют соседний флаг. Переход на точное совпадение регистра не нужен.
