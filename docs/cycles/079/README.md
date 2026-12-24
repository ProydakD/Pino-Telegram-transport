# 079. Проверить закрытие во время форматирования

Ветка: `cycles/079`. Вход: `67023776cb76c1f28c1df551a7532dcb355f3d0f`.

## Исходное состояние

При destroy во время пользовательского Promise код должен отпустить подписчиков и не вызвать последующий send.

Наблюдение до решения:

```json
[true,0]
```

## Выбор

1. Проверить закрытие во время форматирования.
2. Дожидаться внешнего форматтера даже после destroy.

Выбран первый вариант. Внешний Promise может не завершиться. Отмена должна остановить новые отправки и разблокировать ожидающих.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let release;const gate=new Promise(r=>release=r);let sends=0;const s=transport({...defaults,send:async()=>{sends++},formatMessage:async()=>{await gate;return {text:'ok'}}});s.write('{}\n');let flushed=false;s.flush(()=>{flushed=true});await new Promise(setImmediate);const closed=once(s,'close');s.destroy();await closed;await new Promise(setImmediate);const f=flushed;release();await new Promise(setImmediate);return [f,sends]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Событие close и flush получены до освобождения форматтера, последующих отправок нет. Фактическое прерывание стороннего Promise не обещается.
