# 039. Согласовать пробелы в типе медиа с остальными полями

Ветка: `cycles/039`. Вход: `352af138148c1231a570a4e3f3a8615850aa8daa`.

## Исходное состояние

readString обрезает пробелы у имени файла и URL, но тип проходит только toLowerCase.

Наблюдение до решения:

```json
["text","text","text"]
```

## Выбор

1. Согласовать пробелы в типе медиа с остальными полями.
2. Распознавать любые строки с подстрокой photo.

Выбран первый вариант. Точное сравнение очищенного слова не активирует вложения на похожих значениях.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return (await run({},[' Photo ','photograph','DOCUMENT '].map(messageType=>({level:30,messageType,mediaUrl:'id'})))).sent.map(p=>p.photo?'photo':p.document?'document':'text')
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/presets.ts`. После изменения:

```json
["photo","text","document"]
```

**Решение (исправлено).** Применили уже существующий readString для нормализации типа. Сходные слова не превращаются в команды.
