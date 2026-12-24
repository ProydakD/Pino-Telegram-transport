# 063. Проверить повтор после неполной доставки частей

Ветка: `cycles/063`. Вход: `9002c82a1e22897577c02ebf5b61dd2b57001b1a`.

## Исходное состояние

Запоминать событие при первом отправленном фрагменте нельзя: остаток может не дойти. Имитируем ошибку ровно на втором фрагменте.

Наблюдение до решения:

```json
[["abc","def","abc","def"],1]
```

## Выбор

1. Проверить повтор после неполной доставки частей.
2. Запоминать каждый успешный фрагмент отдельно.

Выбран первый вариант. У транспорта нет идентификатора операции для надёжной склейки фрагментов разных вызовов.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const a=[];const {errors}=await run({dedupWindowMs:5000,maxMessageLength:3,splitLongMessages:true,retryAttempts:1,formatMessage:()=>({text:'abcdef'}),send:async p=>{a.push(p.text);if(a.length===2)throw Error('part')}},Array(3).fill({level:30}));return [a,errors.length]
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/dedup-boundaries.test.ts` — Tests  5 passed (5).

Изменения: `tests/dedup-boundaries.test.ts`. После изменения:

```json
[["abc","def","abc","def"],1]
```

**Решение (проверено).** После неудачи повторяется событие целиком; третья копия подавлена после полного успеха. Добавили регрессионный сценарий.
