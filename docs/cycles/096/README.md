# 096. Документировать границы очереди и flush

Ветка: `cycles/096`. Вход: `7426536b98e8168e22a034cff793ab400cfb779b`.

## Исходное состояние

Результаты 073–079 изменяют то, как потребитель видит перегрузку и неполные строки. Проверим поведение при смешанном batch.

Наблюдение до решения:

```json
[[6,0],[2,4],[2,4]]
```

## Выбор

1. Документировать границы очереди и flush.
2. Считать maxQueueSize лимитом памяти всего потока.

Выбран первый вариант. Предел касается ожидающих задач, а не исходного буфера или размера одного события.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all(['block','dropNewest','dropOldest'].map(async overflowStrategy=>{const {sent,errors}=await run({maxQueueSize:1,overflowStrategy},Array(6).fill({level:30}));return [sent.length,errors.length]}))
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
[[6,0],[2,4],[2,4]]
```

**Решение (документация).** В обоих руководствах описали активную задачу, сообщение о каждой потере, ожидание завершённых строк и обработку хвоста.
