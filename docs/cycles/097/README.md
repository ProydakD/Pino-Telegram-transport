# 097. Проверить пример локальной настройки без сети

Ветка: `cycles/097`. Вход: `bce9b03856f07a6295a5cc5c347936370a3950c4`.

## Исходное состояние

Пользователю нужен воспроизводимый способ увидеть новые настройки, не включая реальную доставку. Проверяем пример со сборкой пакета.

Наблюдение до решения:

```json
[1,true,false]
```

## Выбор

1. Проверить пример локальной настройки без сети.
2. Делать обязательный пробный запрос к Telegram.

Выбран первый вариант. Прямой поток с send на stdout показывает итоговое сообщение в автономном окружении и не требует токена.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const messages=[];const stream=transport({...defaults,includeTimestamp:false,includeErrorStack:false,dedupWindowMs:3000,dedupMaxEntries:50,send:async payload=>{messages.push(payload.text)}});const done=once(stream,'finish');const row=JSON.stringify({level:50,msg:'Job failed',err:{message:'offline',stack:'TRACE'}});stream.end(row+'\n'+row+'\n');await done;return [messages.length,messages[0].includes('offline'),messages[0].includes('TRACE')]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
[1,true,false]
```

**Решение (документация).** Добавили двуязычный пример с локальным send. Из двух одинаковых записей выводится одна, без стека. Пример предназначен только для тестовых данных.
