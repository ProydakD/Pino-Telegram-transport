# 016. Проверить приоритет Markdown при разбиении

Ветка: `cycles/016`. Вход: `25e620e2a2b526df9986698740d36b62035013b6`.

## Исходное состояние

После извлечения выбора режима проверяем обратный переход HTML в Markdown, где угловые скобки являются текстом.

Наблюдение до решения:

```json
[["Markdown","<b>x"],["Markdown","yz</"],["Markdown","b>"]]
```

## Выбор

1. Проверить приоритет Markdown при разбиении.
2. Ввести собственный парсер Markdown.

Выбран первый вариант. Проверка определяет предел действующего контракта, не меняя синтаксис клиента.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {sent}=await run({maxMessageLength:4,splitLongMessages:true,formatMessage:()=>({text:'<b>xyz</b>',extra:{parse_mode:'Markdown'}})});return sent.map(x=>[x.parse_mode,x.text])
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Переопределение сохранилось во всех трёх частях; нарезка не обещает баланс Markdown-разметки.
