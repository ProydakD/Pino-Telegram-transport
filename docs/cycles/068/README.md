# 068. Проверить UTF-8 по одному байту до конца потока

Ветка: `cycles/068`. Вход: `8d4db53fa4e2160444eefdec851c5f5ea91ac1e2`.

## Исходное состояние

После правки parseLog проверим границу StringDecoder, CRLF и последнюю запись без LF.

Наблюдение до решения:

```json
["я😀","尾"]
```

## Выбор

1. Проверить UTF-8 по одному байту до конца потока.
2. Перейти на декодирование чанков по отдельности.

Выбран первый вариант. Составные байты одного символа приходят в разных write, поэтому важен сохранённый декодер.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const out=[];const s=transport({...defaults,formatMessage:({log})=>({text:log.msg}),send:async p=>{out.push(p.text)}});const done=once(s,'finish');for(const byte of Buffer.from('{"msg":"я😀"}\r\n{"msg":"尾"}'))s.write(Buffer.from([byte]));s.end();await done;return out
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** Побайтовый ввод восстановлен без потери хвоста. Прямое преобразование каждого чанка отклонено.
