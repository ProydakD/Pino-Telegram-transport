# 100. Проверить сборку на смешанном потоке и свести результаты

Ветка: `cycles/100`. Вход: `03e735ef934bf724c628c3ba8a74fe064e7606d7`.

## Исходное состояние

Отдельно проверены очередь, дубли, уровни, ошибки и вложения. Последняя проверка объединяет их в одном пакете с двумя адресами, один из которых принимает только ошибки.

Наблюдение до решения:

```json
[[[7,"text"],[7,"text"],[8,"text"],[7,"photo"],[8,"photo"]],0,false,3]
```

## Выбор

1. Проверить сборку на смешанном потоке и свести результаты.
2. Суммировать только количество пройденных проверок.

Выбран первый вариант. Перекрёстный опыт выявит потерю адресата, ошибочное подавление медиа или нарушение FIFO, незаметные при изолированных проверках.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const logs=[{level:30,msg:'first'},{level:30,msg:'first'},{level:50,msg:'second',err:{message:'failure',stack:'TRACE'}},{level:50,messageType:'photo',mediaBuffer:Buffer.from('abc'),caption:'img'}];
  const {sent,errors}=await run({chatId:[7,{chatId:8,minLevel:'error'}],includeErrorStack:false,includeTimestamp:false,dedupWindowMs:30000,dedupMaxEntries:10,overflowStrategy:'block',maxQueueSize:1},logs);
  return [sent.map(p=>[p.chat_id,p.photo?'photo':'text']),errors.length,sent.some(p=>p.text?.includes('TRACE')),sent.at(-1).photo.data.length]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/cycles/README.md`. После изменения:

```json
[[[7,"text"],[7,"text"],[8,"text"],[7,"photo"],[8,"photo"]],0,false,3]
```

**Решение (исследование).** Получили три текстовые доставки и две фотографии без ошибок, три исходных байта сохранены. Сводка содержит навигацию, решения, условия проверок и ограничения.
