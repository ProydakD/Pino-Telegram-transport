# 067. Не печатать фрагмент ошибочного JSON

Ветка: `cycles/067`. Вход: `32a54a5d3983134c99c4a0a75b25e6e5ac7c7a15`.

## Исходное состояние

Исключение JSON.parse может включать начало исходной строки. Проверим содержимое диагностики на синтетической метке.

Наблюдение до решения:

```json
[1,true,1]
```

## Выбор

1. Не печатать фрагмент ошибочного JSON.
2. Пересылать исходную строку в onDeliveryError.

Выбран первый вариант. Ошибка входного формата не является ошибкой доставки. Достаточно фиксированного сообщения без текста события.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const out=[];const saved=console.error;try{console.error=(...args)=>out.push(args.join(' '));const {sent}=await run({},'MARKER invalid\n{}\n');return [out.length,out.join('').includes('MARKER'),sent.length]}finally{console.error=saved}
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/index.ts`. После изменения:

```json
[1,false,1]
```

**Решение (исправлено).** Заменили вывод объекта SyntaxError на постоянную диагностику, следующая запись обработана.
