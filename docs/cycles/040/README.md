# 040. Установить предел подписи для прямого вызова пресета

Ветка: `cycles/040`. Вход: `8f4428620d6c1795950b0633fbb4b8855b05a2cb`.

## Исходное состояние

После 033 транспорт ограничивает caption, но сам createMediaFormatter можно вызвать отдельно с увеличенным captionMaxLength.

Наблюдение до решения:

```json
[0,5,1600]
```

## Выбор

1. Установить предел подписи для прямого вызова пресета.
2. Применять предел только в транспорте.

Выбран первый вариант. Пользователю фабрики нужен предсказуемый результат до отправки. Нулевой лимит сохраняет режим без подписи.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  return Promise.all([0,5,2000].map(async captionMaxLength=>{const p=await createMediaFormatter({captionMaxLength})({options:normalize({}),target:{chatId:7},log:{level:30,messageType:'photo',mediaUrl:'id',caption:'a'.repeat(1600)}});return p.text.length}))
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `src/utils.ts`, `src/formatter.ts`, `src/presets.ts`. После изменения:

```json
[0,5,1024]
```

**Решение (исправлено).** Один предел MAX_CAPTION_LENGTH для фабрики и транспорта. Значения выше 1024 ограничены, неверные и дробные значения отклоняются.
