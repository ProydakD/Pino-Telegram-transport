# 098. Проверить состав npm-архива

Ветка: `cycles/098`. Вход: `74751f7e1acb797e73ea1090918fcdac5b65164c`.

## Исходное состояние

В репозитории появились журнал экспериментов, дополнительные тесты и новый модуль media. Проверяем, что получает пользователь пакета.

Наблюдение до решения:

```json
[51,true,true,[]]
```

## Выбор

1. Проверить состав npm-архива.
2. Внести дополнительное исключение в npmignore.

Выбран первый вариант. Фактический состав архива точнее предположений о правилах files.

## Ход проверки

```js
const { u, run, defaults, normalize, transport, once, createMediaFormatter, TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey } = require('./docs/cycles/lab.cjs');
(async () => {
  const {execFileSync}=require('node:child_process');const cmd=process.platform==='win32'?['cmd.exe',['/d','/c','npm','pack','--dry-run','--json','--ignore-scripts']]:['npm',['pack','--dry-run','--json','--ignore-scripts']];const [info]=JSON.parse(execFileSync(...cmd,{encoding:'utf8'}));const files=info.files.map(f=>f.path);return [files.length,files.includes('dist/media.js'),files.includes('dist/index.d.ts'),files.filter(f=>/^(docs|tests|src|\.env)(\/|$)/.test(f))]
})().then(value => console.log(JSON.stringify(value)));
```

**Решение (исследование).** Проверены число файлов, наличие runtime-модуля media и деклараций, список лишних путей. Состав ограничен конфигурацией files; отдельный npmignore не нужен.
