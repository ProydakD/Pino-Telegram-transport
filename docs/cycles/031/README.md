# 031. Не строить текст при готовой подписи

Ветка: `cycles/031`. Вход: `859b3c42d0b0ce82c28e9ee32196ff6c484b1bbb`.

## Исходное состояние

Даже при явной подписи вызывается полный форматтер. Кроме того, выбор фото и документа повторяет один алгоритм.

Наблюдение до решения:

```json
["sendDocument","note",1]
```

## Выбор

1. Не строить текст при готовой подписи.
2. Добавить кеш результата форматтера.

Выбран первый вариант. Сначала разрешаем тип и источник, затем формируем текст только при необходимости.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let reads=0;const options=normalize({}); const log={level:30,messageType:'document',mediaUrl:'id',caption:'note',get context(){reads++;return 'extra'}}; const p=await createMediaFormatter()({options,log,target:{chatId:7}});return [p.method,p.text,reads]
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/presets.ts`. После изменения:

```json
["sendDocument","note",0]
```

**Решение (оптимизация).** Один вызов resolveMediaInput обслуживает оба типа. При явной подписи и корректном файле не читаем контекст. Для отсутствующего файла остаётся текст. Первый запуск вспомогательного скрипта остановился до правок: якорь не учитывал JSDoc. Уточнили диапазон и повторили.
