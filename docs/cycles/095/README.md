# 095. Разграничить мягкое отключение и ошибки настройки

Ветка: `cycles/095`. Вход: `bb7cd6cd540adc51842e23539559340e7ada3c40`.

## Исходное состояние

В документации обещано мягкое отключение при любой ошибке настройки. По коду некорректные численные параметры выбрасывают исключение.

Наблюдение до решения:

```json
["stream","throw","throw","throw"]
```

## Выбор

1. Разграничить мягкое отключение и ошибки настройки.
2. Унифицировать поведение всех ошибок через заглушку.

Выбран первый вариант. Изменение обработчика сейчас замаскировало бы опечатки у клиентов. Описываем реальные границы и миграцию.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const warn=console.warn;console.warn=()=>{};try{return [{chatId:[]},{maxMessageLength:0},{retryAttempts:NaN},{dedupMaxEntries:0}].map(o=>{try{transport({...defaults,...o}).destroy();return 'stream'}catch{return 'throw'}})}finally{console.warn=warn}
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
["stream","throw","throw","throw"]
```

**Решение (документация).** Исправили формулировку failOnInitError и перечислили новые условия проверки для обновляющихся пользователей.
