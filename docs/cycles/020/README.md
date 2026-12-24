# 020. Применить маскирование к имени самого контекста

Ветка: `cycles/020`. Вход: `dc41e44e0b47af440d208768faadd05bb03b5ce3`.

## Исходное состояние

При извлечении значения по contextKeys теряется имя верхнего поля. Вложенное маскирование его уже не видит.

Наблюдение до решения:

```json
[true,true]
```

## Выбор

1. Применить маскирование к имени самого контекста.
2. Запретить назначать чувствительные поля контекстом.

Выбран первый вариант. Заменяем блок маркером согласно действующей настройке, не меняя исходное значение.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([{}, {redactKeys:[]}].map(async opt=>(await run({contextKeys:'Token',...opt},[{level:30,Token:'SAMPLE'}])).text.includes('SAMPLE')))
})().then(value => console.log(JSON.stringify(value)));
```

Проверка: `vitest run tests/format-boundaries.test.ts` — Tests  6 passed (6).

Изменения: `src/utils.ts`, `src/formatter.ts`, `tests/format-boundaries.test.ts`. После изменения:

```json
[false,true]
```

**Решение (исправлено).** extractContext учитывает имя поля без учёта регистра. Пустой redactKeys по-прежнему отключает маскирование.
