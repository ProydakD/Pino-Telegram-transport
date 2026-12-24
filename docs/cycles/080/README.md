# 080. Убрать задержку первой отправки при нулевых часах

Ветка: `cycles/080`. Вход: `a3de65c6db521a66c8a77e361b678c0c15102910`.

## Исходное состояние

RateLimiter трактует отсутствие предыдущего вызова как отметку 0. На тестовых часах это создаёт лишний таймер.

Наблюдение до решения:

```json
false
```

## Выбор

1. Убрать задержку первой отправки при нулевых часах.
2. Хранить фиктивный отрицательный timestamp.

Выбран первый вариант. Отсутствие значения Map уже однозначно отличает новый чат. Также не увеличиваем паузу сверх minDelay при откате часов.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const limiter=new RateLimiter(()=>0);const c=new AbortController();let immediate=false;const task=limiter.wait('a',10000,c.signal).then(()=>{immediate=true},()=>{});await new Promise(setImmediate);const first=immediate;c.abort();await task;return first
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/rate-limiter.ts`. После изменения:

```json
true
```

**Решение (исправлено).** Первый вызов не ждёт. Отрицательный прошедший интервал ограничен нулём, отмена учитывается и на быстром пути.
