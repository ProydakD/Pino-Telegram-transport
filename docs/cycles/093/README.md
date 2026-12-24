# 093. Уточнить правила выбора и маскирования полей

Ветка: `cycles/093`. Вход: `5c3934f734758845fc40ff183f01441150ab09f4`.

## Исходное состояние

После 017–024 пустой список и автоматический выбор дают разные результаты. Проверяем пересечение contextKeys и extraKeys.

Наблюдение до решения:

```json
[[false,true],[false,false],[true,false]]
```

## Выбор

1. Уточнить правила выбора и маскирования полей.
2. Запретить выбирать контекст явно как дополнительное поле.

Выбран первый вариант. Пользователю полезен контроль над переносом поля между секциями.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const logs=[{level:30,ctx:'context-tag',job:'extra-tag'}];return Promise.all([undefined,[],['ctx']].map(async extraKeys=>{const {text}=await run({extraKeys,includeContext:false},logs);return [text.includes('context-tag'),text.includes('extra-tag')]}))
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
[[false,true],[false,false],[true,false]]
```

**Решение (документация).** Зафиксировали поведение пустого списка, псевдонимов, маскирования и пользовательского форматтера в обеих локалях.
