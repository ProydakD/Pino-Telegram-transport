# 083. Унифицировать сборку секций compact и verbose

Ветка: `cycles/083`. Вход: `b27f4ffec79c5edea06cccd92ea77d803532199e`.

## Исходное состояние

В двух пресетах дублируются условия для Context, Error и Extras. Проверим идентичную семантику при скрытом стеке и ложном контексте.

Наблюдение до решения:

```json
[[true,true,true,false,true,true],[true,true,true,false,true,true]]
```

## Выбор

1. Унифицировать сборку секций compact и verbose.
2. Объединить пресеты в одну функцию с флагами для всех деталей.

Выбран первый вариант. Сохраняем две формы заголовка и передаём только способ отрисовки блоков.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all(['compact','verbose'].map(async formatPreset=>{const {text}=await run({formatPreset,includeErrorStack:false},[{level:30,context:false,err:{message:'err',stack:'TRACE'},other:'EXTRA'}]);return ['Context','Error','Extras','TRACE','false','EXTRA'].map(key=>text.includes(key))}))
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/formatter.ts`. После изменения:

```json
[[true,true,true,false,true,true],[true,true,true,false,true,true]]
```

**Решение (упрощено).** Единый appendLogSections выбирает и маскирует содержимое. Разметка и порядок блоков сохранены.
