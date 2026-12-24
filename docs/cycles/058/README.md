# 058. Завершать очистку на первой свежей записи

Ветка: `cycles/058`. Вход: `506ce427476a2e7543240dbfcdf6f1771b00c9d4`.

## Исходное состояние

Окно одно на весь Map. Если поддерживать порядок времени вставки, остаток после первой свежей записи проверять не нужно.

Наблюдение до решения:

```json
[[500,23,true],[2000,87,true],[4000,319,true]]
```

## Выбор

1. Завершать очистку на первой свежей записи.
2. Добавить фоновый таймер на каждый ключ.

Выбран первый вариант. Порядок Map не требует таймеров. Повторно запомненный ключ переносим в конец; при ходе часов назад начинаем окно заново.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return [500,2000,4000].map(n=>{const d=new TextMessageDeduper({windowMs:60000,now:()=>1});const t=performance.now();for(let i=0;i<n;i++){const k='k'+i;if(!d.shouldSuppress(k))d.remember(k)}return [n,Math.round(performance.now()-t),d.shouldSuppress('k0')]})
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/text-message-deduper.ts`. После изменения:

```json
[[500,3,true],[2000,2,true],[4000,4,true]]
```

**Решение (оптимизация).** Введены перенос обновлённого ключа в конец и ранняя остановка при очистке. Замеры зависят от окружения; таймеры не добавлены.
