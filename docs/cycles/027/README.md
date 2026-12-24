# 027. Проверить экранирование заголовков и даты

Ветка: `cycles/027`. Вход: `d16cdfa8bb799849479e6f240c0717da1391cf02`.

## Исходное состояние

После изменения заголовка остаются независимые поля time и headings, которые могут содержать знаки разметки.

Наблюдение до решения:

```json
[true,true,true,true]
```

## Выбор

1. Проверить экранирование заголовков и даты.
2. Предварительно экранировать всю собранную строку.

Выбран первый вариант. Проверяем каждое поле на примере нераспознанной даты, чтобы исключить повторное экранирование.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {text}=await run({headings:{time:'<clock>',context:'A&B'}},[{level:50,msg:'<msg>',time:'<bad>',context:'hello'}]);return [text.includes('&lt;clock&gt;'),text.includes('A&amp;B'),text.includes('&lt;bad&gt;'),text.includes('&lt;msg&gt;')]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (отклонено).** Все четыре значения уже закодированы. Отказались от второго общего прохода: он испортил бы служебную разметку и сущности.
