# 075. Выделять строки по требованию

Ветка: `cycles/075`. Вход: `a724a69ae8b61e29bc99440884e2cf5578352503`.

## Исходное состояние

В 074 обработка объектов ограничена, но extractLines заранее резервирует массив всех строк.

Наблюдение до решения:

```json
[500,"0","499"]
```

## Выбор

1. Выделять строки по требованию.
2. Делить строку целиком через split.

Выбран первый вариант. Генератор отдаст по одной строке и сохранит только необработанную часть чанка.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const rows=Array.from({length:500},(_,i)=>JSON.stringify({level:30,msg:String(i)}));const {sent}=await run({maxQueueSize:2,overflowStrategy:'block',formatMessage:({log})=>({text:log.msg})},rows.join('\r\n\n'));return [sent.length,sent[0].text,sent.at(-1).text]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/index.ts`. После изменения:

```json
[500,"0","499"]
```

**Решение (оптимизация).** extractLines теперь генератор. Смещаем pendingText до yield. Проверены пустые строки, CRLF и последний фрагмент без LF.
