# 004. Проверить сохранность смешанного текста

Ветка: `cycles/004`. Вход: `8e922d06b088d5933b7068b3e89cbde728f40ac6`.

## Исходное состояние

Проверка двух эмодзи не покрывает переменные позиции около границы, кириллицу и переносы.

Наблюдение до решения:

```json
741
```

## Выбор

1. Проверить сохранность смешанного текста.
2. Добавить внешний генератор случайных строк.

Выбран первый вариант. Короткую матрицу можно полностью перебрать и повторить.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  let cases=0; for(let n=1;n<40;n++)for(let width=2;width<=20;width++){const s='a'.repeat(n)+'я😀\n🚀é'.repeat(7);const parts=u.splitText(s,width); if(parts.some(p=>p.length>width)||parts.map(p=>Buffer.from(p).toString()).join('')!==s)throw Error('loss');cases++} return cases
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Во всех 741 комбинациях восстановлен исходный текст, ширина от 2 до 20 не превышена.
