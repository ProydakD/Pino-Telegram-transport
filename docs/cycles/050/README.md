# 050. Отклонять ошибочные списки ключей заранее

Ветка: `cycles/050`. Вход: `a6b3d6322b9d9624062944973e96ac268e0400d6`.

## Исходное состояние

После 049 строковый extraKeys из JavaScript останется строкой и не поддерживает filter. Числовой contextKeys мешает приведению регистра.

Наблюдение до решения:

```json
[true,true,true,true]
```

## Выбор

1. Отклонять ошибочные списки ключей заранее.
2. Отбрасывать элементы неверного типа.

Выбран первый вариант. Явная ошибка не даст случайно расширить выбор полей. Допустимые пустые массивы не трогаем.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [{extraKeys:'id'},{contextKeys:[1]},{extraKeys:[]},{contextKeys:'ctx'}].map(o=>{try{normalize(o);return true}catch{return false}})
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`. После изменения:

```json
[false,false,true,true]
```

**Решение (исправлено).** Проверяем строковые типы ключей до создания потока. Поддержку одиночной строки оставили только для contextKeys.
