# 078. Проверить flush на оборванной строке

Ветка: `cycles/078`. Вход: `2da406262c74e6ca75e266b439790b5395fbf64d`.

## Исходное состояние

Ожидание записи и завершение NDJSON-строки относятся к разным этапам. flush не должен закрыть строку до прихода продолжения.

Наблюдение до решения:

```json
[0,["partial"]]
```

## Выбор

1. Проверить flush на оборванной строке.
2. Принудительно разбирать хвост при каждом flush.

Выбран первый вариант. Для потока из нескольких чанков принудительный разбор потерял бы разделённый объект.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const out=[];const s=transport({...defaults,send:async p=>{out.push(p.text)},formatMessage:({log})=>({text:log.msg})});s.write('{"msg":"par');await new Promise(r=>s.flush(r));const before=out.length;const done=once(s,'finish');s.end('tial"}');await done;return [before,out]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** flush не отправил промежуточный фрагмент. end собрал одно сообщение partial. Принудительный разбор в flush отклонён.
