# 089. Проверить совместную работу настроек через Pino

Ветка: `cycles/089`. Вход: `4d4afa47b6a6fd76e527cb98e676ef9133fb6a76`.

## Исходное состояние

До этого новые параметры проверялись через прямые записи NDJSON. Pino добавляет свои поля и метку времени.

Наблюдение до решения:

```json
[1,[true,false,false,true]]
```

## Выбор

1. Проверить совместную работу настроек через Pino.
2. Синтезировать ещё один объект вручную.

Выбран первый вариант. Реальная запись установленного Pino в локальный поток проверяет весь путь без внешнего запроса.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const pino=require('pino');const sent=[];const s=transport({...defaults,formatPreset:'compact',includeTimestamp:false,includeErrorStack:false,dedupWindowMs:5000,dedupMaxEntries:10,send:async p=>{sent.push(p)}});const logger=pino(s);for(let n=0;n<2;n++)logger.error({err:{message:'failure',stack:'TRACE'},context:{token:'MARKER'}},'oops');const done=once(s,'finish');s.end();await done;return [sent.length,['failure','TRACE','MARKER','[REDACTED]'].map(v=>sent[0].text.includes(v))]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Две одинаковые записи дали одну доставку. Причина ошибки видна, стек и исходное значение token отсутствуют, есть маркер маскирования.
