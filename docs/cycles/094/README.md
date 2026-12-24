# 094. Согласовать документацию о лимитах текста и подписи

Ветка: `cycles/094`. Вход: `3020bd569a7d5139541f4ba9e6446ff78481ae03`.

## Исходное состояние

В старом описании упоминается только sendPhoto. Проверим комбинацию общего и медийного лимита для документа.

Наблюдение до решения:

```json
[1,"aaaaaaaaaaa..."]
```

## Выбор

1. Согласовать документацию о лимитах текста и подписи.
2. Описать только значение по умолчанию.

Выбран первый вариант. Порядок лимитов и особенности разметки нужны при выборе настроек.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent}=await run({maxMessageLength:14,splitLongMessages:true,formatMessage:createMediaFormatter({captionMaxLength:20})},[{level:30,messageType:'document',mediaUrl:'id',caption:'a'.repeat(25)}]);return [sent.length,sent[0].caption]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
[1,"aaaaaaaaaaa..."]
```

**Решение (документация).** Уточнили приоритет caption, отсутствие дублирования файла в автоподписи, ограничения малых ширин и границ Unicode.
