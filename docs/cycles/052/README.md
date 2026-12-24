# 052. Проверить старт без валидных чатов

Ветка: `cycles/052`. Вход: `28e6826857e812cb78cd2fe9ba66dfec9f95439e`.

## Исходное состояние

Изменённая нормализация адресов может повлиять на failOnInitError и flush заглушки.

Наблюдение до решения:

```json
[1,0,"NO_CHAT_TARGET"]
```

## Выбор

1. Проверить старт без валидных чатов.
2. Удалить мягкий режим для ошибок настройки.

Выбран первый вариант. Клиентам важно завершение потока при отсутствии конфигурации, без отправки данных.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let warned=0,calls=0,code;const original=console.warn;try{console.warn=()=>warned++;const s=transport({...defaults,chatId:' ',send:async()=>{calls++}});const done=once(s,'finish');s.end('{}\n');await done;await new Promise(r=>s.flush(r));try{transport({...defaults,chatId:' ',failOnInitError:true})}catch(e){code=e.code}}finally{console.warn=original}return [warned,calls,code]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Заглушка завершила finish и flush, вывела одно предупреждение, send не вызван. В строгом режиме код ошибки NO_CHAT_TARGET.
