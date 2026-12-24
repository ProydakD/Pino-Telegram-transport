# 091. Описать настройку компактных уведомлений

Ветка: `cycles/091`. Вход: `00213a5e1ae9e53bd901d606ff77dc7c805be1a1`.

## Исходное состояние

У потребителя есть два новых флага, но их нет в таблицах. Сверяем вариант без времени и стека с пресетом compact.

Наблюдение до решения:

```json
"❗ ERROR stop\n<pre>Error={&quot;message&quot;:&quot;failure&quot;}</pre>"
```

## Выбор

1. Описать настройку компактных уведомлений.
2. Вынести отдельную страницу про каждый флаг.

Выбран первый вариант. Общие таблицы конфигурации остаются местом поиска, без дублирующих страниц.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const s=await run({formatPreset:'compact',includeTimestamp:false,includeErrorStack:false},[{level:50,msg:'stop',time:0,err:{message:'failure',stack:'TRACE'}}]);return s.text
})().then(value => console.log(JSON.stringify(value)));
```

Изменения: `docs/configuration.ru.md`, `docs/configuration.en.md`. После изменения:

```json
"❗ ERROR stop\n<pre>Error={&quot;message&quot;:&quot;failure&quot;}</pre>"
```

**Решение (документация).** В обе локали добавлены includeTimestamp и includeErrorStack с типами, значениями по умолчанию и областью действия.
