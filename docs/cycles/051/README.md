# 051. Валидировать глобальный режим форматирования

Ветка: `cycles/051`. Вход: `52e1a9fe6d985cd24270a7567dcef2e4d954f761`.

## Исходное состояние

Глобальный parseMode из JavaScript уходит в payload без сверки с допустимыми значениями.

Наблюдение до решения:

```json
["HTML","Markdown","MarkdownV2","html","unknown"]
```

## Выбор

1. Валидировать глобальный режим форматирования.
2. Молча заменять любую опечатку на HTML.

Выбран первый вариант. При ошибочном режиме синтаксис текста неоднозначен, полезнее раннее сообщение.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return ['HTML','Markdown','MarkdownV2','html','unknown'].map(parseMode=>{try{return normalize({parseMode}).parseMode}catch{return 'invalid'}})
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
["HTML","Markdown","MarkdownV2","invalid","invalid"]
```

**Решение (исправлено).** Добавлена явная проверка parseMode. Пустое значение null как и раньше выбирает дефолт.
