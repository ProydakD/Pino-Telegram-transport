# 037. Проверить срез типизированного массива

Ветка: `cycles/037`. Вход: `d67bb54f7f7d57729b1933f278472f52e2291db9`.

## Исходное состояние

Общий преобразователь возвращает Uint8Array без копирования. Проверим, что видимый диапазон не расширяется до исходного ArrayBuffer.

Наблюдение до решения:

```json
[[42,7],"slice.bin"]
```

## Выбор

1. Проверить срез типизированного массива.
2. Копировать каждый массив перед отправкой.

Выбран первый вариант. Проверяем байты и метаданные на границе send без дополнительной аллокации.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const data=Uint8Array.from([99,42,7,88]).subarray(1,3); const p=(await run({formatMessage:()=>({method:'sendDocument',text:'doc',extra:{document:{data,filename:'slice.bin'}}})})).sent[0];return [[...p.document.data],p.document.filename]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** До send дошли только 42 и 7 и имя файла. Вводить обязательную копию для каждого среза нет оснований.
