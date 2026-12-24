# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [2.2.0](https://github.com/ProydakD/pino-telegram-transport/compare/v2.1.0...v2.2.0) (2026-12-24)

При обновлении проверьте [настройки транспорта](docs/configuration.ru.md): некорректные лимиты, задержки и списки ключей теперь вызывают ошибку при инициализации даже при `failOnInitError: false`. Фильтры `minLevel` для транспорта и чатов одинаково обрабатывают `40`, `"40"` и `"warn"`.

### Features

* **formatter:** скрывать стек ошибки при `includeErrorStack: false` ([098dadb](https://github.com/ProydakD/pino-telegram-transport/commit/098dadb83accbac16c498e4f661439238083fec9))
* **formatter:** скрывать время во встроенных форматтерах при `includeTimestamp: false` ([2b08484](https://github.com/ProydakD/pino-telegram-transport/commit/2b08484096127292fb29231fee67e9f90881676e))
* **transport:** ограничивать число ключей дедупликации с помощью `dedupMaxEntries` ([fab4ecd](https://github.com/ProydakD/pino-telegram-transport/commit/fab4ecd2bbfa9cf8eb300e46e468a85a218a0810))
* **cycles:** уточнить публичные типы для форматтеров ([e993ac2](https://github.com/ProydakD/pino-telegram-transport/commit/e993ac26a2b25604fb54bb08833a5e5d6d43eac5))


### Bug Fixes

* исправить подписи MarkdownV2, уровни Pino и дедупликацию URL ([34265ac](https://github.com/ProydakD/pino-telegram-transport/commit/34265ac4321a7f068c804edcc50741009066f7df))
* сохранить уровни Pino и разметку подписей при загрузке файлов ([5a40cf4](https://github.com/ProydakD/pino-telegram-transport/commit/5a40cf44bd23a6247b642c9fda7e166ef4a7a806))
* сохранить уровни Pino, методы отправки и разметку подписей ([6aafba2](https://github.com/ProydakD/pino-telegram-transport/commit/6aafba23cb5477ecb5f194635a6cf89822b1b956))
* **cycles:** валидировать глобальный режим форматирования ([28e6826](https://github.com/ProydakD/pino-telegram-transport/commit/28e6826857e812cb78cd2fe9ba66dfec9f95439e))
* **cycles:** избежать тихого искажения некорректных байтов ([d67bb54](https://github.com/ProydakD/pino-telegram-transport/commit/d67bb54f7f7d57729b1933f278472f52e2291db9))
* **cycles:** изолировать отказ наблюдателя доставки ([4c8127c](https://github.com/ProydakD/pino-telegram-transport/commit/4c8127cdf14d5adfea61abc2fc4df13a78288bd5))
* **cycles:** изолировать сбой форматирования одного адреса ([706a610](https://github.com/ProydakD/pino-telegram-transport/commit/706a6103b3edb954083d40c8f405ea34704b1041))
* **cycles:** изолировать списки полей после настройки ([a6b3d63](https://github.com/ProydakD/pino-telegram-transport/commit/a6b3d6322b9d9624062944973e96ac268e0400d6))
* **cycles:** исключить загруженные байты из автоподписи ([3d81be4](https://github.com/ProydakD/pino-telegram-transport/commit/3d81be466856cabcb85844c2f4e5fc30d07bce39))
* **cycles:** исключить ложный успех при NaN попыток ([d6b4f00](https://github.com/ProydakD/pino-telegram-transport/commit/d6b4f005d08158f1d12ddccae4dcec2e9a7cf02c))
* **cycles:** исключить пустой блок ошибки ([b27f4ff](https://github.com/ProydakD/pino-telegram-transport/commit/b27f4ffec79c5edea06cccd92ea77d803532199e))
* **cycles:** исключить пустой HTML-фрагмент при малом лимите ([c362fd3](https://github.com/ProydakD/pino-telegram-transport/commit/c362fd36fd2f9d999a0fb8915eb8650c7ceda1b8))
* **cycles:** маскировать весь блок ошибки по ключу err ([2e0e6a2](https://github.com/ProydakD/pino-telegram-transport/commit/2e0e6a2e62f6c32b7eb2979fec500c2afbc3819d))
* **cycles:** не выключать дедлайн из-за бесконечного значения ([a60a900](https://github.com/ProydakD/pino-telegram-transport/commit/a60a90088ebc03e9c36dba3af3134188f3c3171e))
* **cycles:** не допустить переполнения таймера запроса ([40b63f3](https://github.com/ProydakD/pino-telegram-transport/commit/40b63f3a1296fcb049ab477212753dc4bbbcec1c))
* **cycles:** не дублировать псевдонимы контекста в Extras ([dc41e44](https://github.com/ProydakD/pino-telegram-transport/commit/dc41e44e0b47af440d208768faadd05bb03b5ce3))
* **cycles:** не отправлять записи без уровня в silent ([3d60e86](https://github.com/ProydakD/pino-telegram-transport/commit/3d60e86b4a10162b0e3bb554fc5256d421bf02dc))
* **cycles:** не печатать фрагмент ошибочного JSON ([8d4db53](https://github.com/ProydakD/pino-telegram-transport/commit/8d4db53fa4e2160444eefdec851c5f5ea91ac1e2))
* **cycles:** обеспечить честное ограничение очереди block ([5330296](https://github.com/ProydakD/pino-telegram-transport/commit/53302961c4f34de7da7b87be3443cb6270953a3c))
* **cycles:** обрабатывать пробельный токен как отсутствующий ([f068386](https://github.com/ProydakD/pino-telegram-transport/commit/f0683860385f3b775c94c28861b7829399054b38))
* **cycles:** обработать нестандартный тип msg без потери записи ([6e7ffa4](https://github.com/ProydakD/pino-telegram-transport/commit/6e7ffa4d3c28aff5a6ce5a0f848da8307cb1ef12))
* **cycles:** отклонять ошибочные списки ключей заранее ([52e1a9f](https://github.com/ProydakD/pino-telegram-transport/commit/52e1a9fe6d985cd24270a7567dcef2e4d954f761))
* **cycles:** отличать объект лога от произвольного JSON ([32a54a5](https://github.com/ProydakD/pino-telegram-transport/commit/32a54a5d3983134c99c4a0a75b25e6e5ac7c7a15))
* **cycles:** отфильтровать пустые идентификаторы чатов ([c95c92b](https://github.com/ProydakD/pino-telegram-transport/commit/c95c92b03dc5e3c5f376789cca23c275c0cb4c82))
* **cycles:** отчитываться о каждом отброшенном событии ([65a9dc7](https://github.com/ProydakD/pino-telegram-transport/commit/65a9dc798421a9703cc8fbd955069e5fe596816c))
* **cycles:** получить детерминированный порядок имён полей ([86c7195](https://github.com/ProydakD/pino-telegram-transport/commit/86c71954399aef41a1a2fd7d327378dd16752993))
* **cycles:** применить маскирование к имени самого контекста ([23a1f1e](https://github.com/ProydakD/pino-telegram-transport/commit/23a1f1e5b9b9f2ff449855bf9fffd7f7cf12e0f1))
* **cycles:** проверять числа для задержек и backoff ([1097bc4](https://github.com/ProydakD/pino-telegram-transport/commit/1097bc4402576346a5149a180bd88bbc77b5ed73))
* **cycles:** проверять ширину сообщения при создании транспорта ([39fe6d6](https://github.com/ProydakD/pino-telegram-transport/commit/39fe6d64992514ae28bdb14c44df42ffb0d75fe3))
* **cycles:** пропускать пробельные строки без ложных ошибок ([0da5307](https://github.com/ProydakD/pino-telegram-transport/commit/0da530784f9eea67bec222d1fee7970a4dfb76db))
* **cycles:** различать нулевой и отсутствующий уровень ([d16cdfa](https://github.com/ProydakD/pino-telegram-transport/commit/d16cdfa8bb799849479e6f240c0717da1391cf02))
* **cycles:** соблюдать пустой список Extras ([1166a57](https://github.com/ProydakD/pino-telegram-transport/commit/1166a576681132cea4474c64b29af6e255fdace6))
* **cycles:** согласовать пробелы в типе медиа с остальными полями ([8f44286](https://github.com/ProydakD/pino-telegram-transport/commit/8f4428620d6c1795950b0633fbb4b8855b05a2cb))
* **cycles:** сохранить имя для обёртки без метаданных ([352af13](https://github.com/ProydakD/pino-telegram-transport/commit/352af138148c1231a570a4e3f3a8615850aa8daa))
* **cycles:** сохранить ложные и нулевые значения контекста ([521cb68](https://github.com/ProydakD/pino-telegram-transport/commit/521cb68274cce60ca2dac59a81c50272618e6c79))
* **cycles:** сохранить пары UTF-16 при разбиении ([9ad3be3](https://github.com/ProydakD/pino-telegram-transport/commit/9ad3be3be51f2c37909e8d9cd514417a2059695a))
* **cycles:** сравнивать метаданные независимо от порядка ключей ([0291d46](https://github.com/ProydakD/pino-telegram-transport/commit/0291d4699b48b77c12e1373a0fd006a9a2949e3b))
* **cycles:** убрать задержку первой отправки при нулевых часах ([2ea1437](https://github.com/ProydakD/pino-telegram-transport/commit/2ea14378f3318bec54c09448ced3395b51239cb5))
* **cycles:** унифицировать обработку ошибок в форматтерах ([4c4aabe](https://github.com/ProydakD/pino-telegram-transport/commit/4c4aabe322861e3a7e114fed8a4f61c114e1b39a))
* **cycles:** установить предел подписи для прямого вызова пресета ([bf3f81a](https://github.com/ProydakD/pino-telegram-transport/commit/bf3f81a3c827947bff44573ead9cf3f3319e7624))
* **cycles:** устранить повреждение символа перед многоточием ([3b14132](https://github.com/ProydakD/pino-telegram-transport/commit/3b14132a852c8abee19c80c44c665bad7be7ba73))
* **cycles:** учитывать режим форматтера при усечении ([25e620e](https://github.com/ProydakD/pino-telegram-transport/commit/25e620e2a2b526df9986698740d36b62035013b6))
* **cycles:** учитывать явную подпись в общем ограничении ([37a7a3d](https://github.com/ProydakD/pino-telegram-transport/commit/37a7a3dbab9e977a07a60a4e8ec58bdc7f015387))
* **formatter:** искать следующий ключ контекста после null ([7eaff63](https://github.com/ProydakD/pino-telegram-transport/commit/7eaff637fa3d03ffca8d4c941c1d4b7b63cb2137))
* **formatter:** исключить отключённый стек до маскирования ошибки ([3fc7646](https://github.com/ProydakD/pino-telegram-transport/commit/3fc76464fbd9dd21d54a68835815171118cb1fa5))
* **formatter:** не отправлять пустые части длинных сообщений ([d3afb57](https://github.com/ProydakD/pino-telegram-transport/commit/d3afb57d23852d005252c789713b8f972c9f0983))
* **formatter:** отключать Markdown при разрыве разметки ([dcaa18d](https://github.com/ProydakD/pino-telegram-transport/commit/dcaa18dbddbaf8f403fbc06899d19021736b32b0))
* **formatter:** распознавать parse_mode без учёта регистра ([84b9805](https://github.com/ProydakD/pino-telegram-transport/commit/84b9805aac1e960b2a45eaa55371b0eb7491febd))
* **formatter:** сохранять невыбранные поля контекста в Extras ([146de05](https://github.com/ProydakD/pino-telegram-transport/commit/146de05c8b5483df230b9bafbed45b9661c59e80))
* **formatter:** читать поля форматтера один раз на сообщение ([011fa71](https://github.com/ProydakD/pino-telegram-transport/commit/011fa71629a428fe0d9ba5505dbd0c01defd12c1))
* **media:** отключить разбор Markdown при срезе разметки подписи ([24ccf8c](https://github.com/ProydakD/pino-telegram-transport/commit/24ccf8cfddcc3c6ec2cb9fa7b906fae7919e5062))
* **media:** сохранить поля из toJSON при пересчёте диапазонов подписи ([0d5fe3e](https://github.com/ProydakD/pino-telegram-transport/commit/0d5fe3ea93852934ba806850d4c6cd817266a628))
* **media:** сохранить ссылки в подписях медиа по URL и file_id ([ef84c4b](https://github.com/ProydakD/pino-telegram-transport/commit/ef84c4bc37ae5752cf1fcf5a01c1c72f2478ba93))
* **media:** сохранить ссылки при parse_mode none ([dff1308](https://github.com/ProydakD/pino-telegram-transport/commit/dff1308fcd1f32560684044a78bf7531cd78f2b0))
* **proxy:** дождаться TLS перед передачей туннеля HTTP-клиенту ([0217785](https://github.com/ProydakD/pino-telegram-transport/commit/02177850b1bb573297325260cdab2740f74089be))
* **transport:** учитывать строковые уровни Pino при фильтрации ([5d2b45c](https://github.com/ProydakD/pino-telegram-transport/commit/5d2b45c0a91912e0fc5b5552f49372709a92be41))

## [2.1.0](https://github.com/ProydakD/pino-telegram-transport/compare/v2.0.1...v2.1.0) (2026-12-02)


### Features

* **cli:** поддержать прокси в проверке и генерации настроек ([b4493cf](https://github.com/ProydakD/pino-telegram-transport/commit/b4493cfd9cf0f9cdacc3f0fd771bea680586aa9a))
* **transport:** добавить доставку через HTTP(S)- и SOCKS5-прокси ([87ace1b](https://github.com/ProydakD/pino-telegram-transport/commit/87ace1be43981d2508a79fddfbd54dbbc5b7fde9))


### Bug Fixes

* **proxy:** делить остаток дедлайна между адресами SOCKS5 ([7399b06](https://github.com/ProydakD/pino-telegram-transport/commit/7399b06962e15ea27443ceb1179b4cf9f83f1d49))
* **proxy:** исправить выбор IP и повторы CONNECT ([2567ab6](https://github.com/ProydakD/pino-telegram-transport/commit/2567ab6ceb4cce47ed14cb4739ac113cac4843a6))
* **proxy:** исправить HTTPS-запросы и выбор адреса прокси ([a100f2c](https://github.com/ProydakD/pino-telegram-transport/commit/a100f2c94c96f3a7582565c1dd41df504f3da461))
* **proxy:** не повторять отказ TLS из-за слабого ключа ([9f38ea0](https://github.com/ProydakD/pino-telegram-transport/commit/9f38ea092db91669f475dac8fbcb4dda08c08472))
* **proxy:** нормализовать адрес сервера SOCKS5 до подключения ([4e519fd](https://github.com/ProydakD/pino-telegram-transport/commit/4e519fd569f39e5f6d2fd191259d9e3c6b4a1646))
* **proxy:** ограничить ожидание отдельного адреса SOCKS5 ([fbbf388](https://github.com/ProydakD/pino-telegram-transport/commit/fbbf388702a4607d230d27e65ca8a6412c162cdd))
* **proxy:** отделить порог Retry-After от backoff ([c892e7d](https://github.com/ProydakD/pino-telegram-transport/commit/c892e7d2b3b5aa194d7988b32d02a9869db01d29))
* **proxy:** отклонять непередаваемые учётные данные ([3c6f5fd](https://github.com/ProydakD/pino-telegram-transport/commit/3c6f5fd3d1a4c394f8a5c02493acb51661d5bd98))
* **proxy:** соблюдать дедлайн SOCKS5 и переиспользовать туннели ([229efd3](https://github.com/ProydakD/pino-telegram-transport/commit/229efd3636baa8508551489837e794275d11e2af))
* **proxy:** учесть таймаут DNS и скрыть секреты в ошибках ([49fcebd](https://github.com/ProydakD/pino-telegram-transport/commit/49fcebdd646488261c001ab375c9edd5bdc221ce))
* **proxy:** читать заголовки CONNECT на ранних Node 18 ([d9925bf](https://github.com/ProydakD/pino-telegram-transport/commit/d9925bfc6cbc93664a87fd8e37d7943747b7ab5c))
* **transport:** восстановить маршрут приложения через fetch ([2b06b8a](https://github.com/ProydakD/pino-telegram-transport/commit/2b06b8aecc138a3edc0e8e456db1a259bec1dfe8))
* **transport:** исправить запросы на ранней Node.js 18 ([c098fcc](https://github.com/ProydakD/pino-telegram-transport/commit/c098fcc275f16d9367ad2f6007b7ac837fd200d0))
* **transport:** обойти утечку fetch на Node 18.13–18.16 ([ea8ebf3](https://github.com/ProydakD/pino-telegram-transport/commit/ea8ebf3b15986ec306f481b1ddc66ac812382a4b))
* **transport:** отменять бесполезные повторы доставки ([14dbfc9](https://github.com/ProydakD/pino-telegram-transport/commit/14dbfc9894e462b0b7d75c5e54675366c9e887db))
* **transport:** отправлять вложения на Node 18 без лишних повторов ([ca0d163](https://github.com/ProydakD/pino-telegram-transport/commit/ca0d163564435d3ad3b890564c0a4223f212a0d5))
* **transport:** сохранять HTTP-статус нечитаемого ответа ([b5a7906](https://github.com/ProydakD/pino-telegram-transport/commit/b5a79061d646fb3511cd8ee268d21b68befef637))
* **types:** сохранить импорт пакета с target ES5 ([693dde7](https://github.com/ProydakD/pino-telegram-transport/commit/693dde745bf33be3331eaef87d84f470e87a23e9))
* **types:** сохранить совместимый вход форматтера ([f3fae89](https://github.com/ProydakD/pino-telegram-transport/commit/f3fae89c463529e5df6e1e6550128742e8b88fb6))

### [2.0.1](https://github.com/ProydakD/pino-telegram-transport/compare/v2.0.0...v2.0.1) (2026-03-10)

## [2.0.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.7.3...v2.0.0) (2026-03-10)

### [1.7.3](https://github.com/ProydakD/pino-telegram-transport/compare/v1.7.1...v1.7.3) (2026-03-10)

### [1.7.1](https://github.com/ProydakD/pino-telegram-transport/compare/v1.7.0...v1.7.1) (2026-03-09)


### Documentation

* обновлена документация для использования сериализуемых опций в транспорте ([7014f9f](https://github.com/ProydakD/pino-telegram-transport/commit/7014f9f5db8462d1185827359d3920303f963c79))

## [1.7.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.6.0...v1.7.0) (2025-10-01)


### Features

* **utils:** добавлена обработка типов threadId и подключен dotenv ([583e45b](https://github.com/ProydakD/pino-telegram-transport/commit/583e45b75f89b6873415917ea79ace41bfeecd53))

## [1.6.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.5.1...v1.6.0) (2025-10-01)

### Features

- **фильтрация логов:** добавлена возможность ограничения логов по уровню через `minLevel` ([92a3279](https://github.com/ProydakD/pino-telegram-transport/commit/92a32793ebcc15ac5412b17299f72a5e5b2c3f25))

### [1.5.1](https://github.com/ProydakD/pino-telegram-transport/compare/v1.5.0...v1.5.1) (2025-09-19)

### Documentation

- **transport:** добавлены JSDoc-комментарии ко всем функциям ([3342d8b](https://github.com/ProydakD/pino-telegram-transport/commit/3342d8b0ea0b9806a4c63596189726f3d6e3f8ae))

## [1.5.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.4.4...v1.5.0) (2025-09-19)

### Features

- **cli:** добавлена проверка темы форума через отправку и удаление беззвучного сообщения ([936724b](https://github.com/ProydakD/pino-telegram-transport/commit/936724b5097aa784a43d0a0843ce6b94ab3c521a))
- **cli:** добавлена утилита CLI для проверки и генерации конфигурации ([cde8ce2](https://github.com/ProydakD/pino-telegram-transport/commit/cde8ce20439a1c973e12ef6b9757f768dff4b2ac))

### Bug Fixes

- **cli:** заменён метод editForumTopic на getForumTopic для получения информации о теме ([c027457](https://github.com/ProydakD/pino-telegram-transport/commit/c0274578a7712723b68036401bb31fae6f6a0cbc))

### [1.4.4](https://github.com/ProydakD/pino-telegram-transport/compare/v1.4.3...v1.4.4) (2025-09-18)

### Documentation

- **package.json:** описание пакета переведено на английский язык ([8701243](https://github.com/ProydakD/pino-telegram-transport/commit/8701243fd1ed2a3f8f1dcb51071326969b2ea50e))

### [1.4.3](https://github.com/ProydakD/pino-telegram-transport/compare/v1.4.2...v1.4.3) (2025-09-18)

### Documentation

- **readme:** документация разделена на русскую и английскую версии и обновлён корневой README ([1e18ebc](https://github.com/ProydakD/pino-telegram-transport/commit/1e18ebcda847b27c4372afd0dd5752a608e387c3))

### [1.4.2](https://github.com/ProydakD/pino-telegram-transport/compare/v1.4.1...v1.4.2) (2025-09-18)

### Documentation

- **changelog,readme:** обновлено описание в README и удалены лишние пустые строки в CHANGELOG ([bc5204e](https://github.com/ProydakD/pino-telegram-transport/commit/bc5204e8222a4d14ab78f9a14dc931861162502f))

### [1.4.1](https://github.com/ProydakD/pino-telegram-transport/compare/v1.4.0...v1.4.1) (2025-09-18)

### Documentation

- **package:** обновлено описание и добавлены новые ключевые слова ([c176297](https://github.com/ProydakD/pino-telegram-transport/commit/c176297ea24ba3b10f6fc295cf78ab3e5f148861))

## [1.4.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.3.1...v1.4.0) (2025-09-18)

### Features

- **adapters:** добавлены адаптеры логирования для NestJS, Fastify и Lambda ([7c35b09](https://github.com/ProydakD/pino-telegram-transport/commit/7c35b096387609561c092f4afc71603090481628))

### Documentation

- **frameworks:** добавлен раздел интеграции с NestJS, Fastify и AWS Lambda ([f18ecdd](https://github.com/ProydakD/pino-telegram-transport/commit/f18ecdd1b79aecee1b2fc31fbb82e66dfdfc535e))

### Refactoring

- **adapters:** NestLoggerOverrides заменён на псевдоним типа NestLoggerOptions ([20f9e5c](https://github.com/ProydakD/pino-telegram-transport/commit/20f9e5c9c6bfe8152e40c264ec41461bf44a7cc7))

### [1.3.1](https://github.com/ProydakD/pino-telegram-transport/compare/v1.3.0...v1.3.1) (2025-09-18)

## [1.3.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.2.0...v1.3.0) (2025-09-18)

### Features

- **examples:** добавлен пример повторных попыток отправки сообщений в Telegram ([1717740](https://github.com/ProydakD/pino-telegram-transport/commit/1717740df49ae2b1a2c8ff88401188ad5a8fb0ea))
- **telegram:** добавлена поддержка sendPhoto и sendDocument через TelegramRequest ([e152909](https://github.com/ProydakD/pino-telegram-transport/commit/e1529094e1db5c5ad2bd80170a5975e5a872c591))

### Bug Fixes

- **formatter:** заменён значок ERROR на ❗ ([a6a5179](https://github.com/ProydakD/pino-telegram-transport/commit/a6a517951eae7975986578dd98fbaf0bf67f9c40))

### Tests

- **transport:** обновлены тесты Telegram-транспорта ([1b60998](https://github.com/ProydakD/pino-telegram-transport/commit/1b60998257c45c8bf5f93f9797f4444488459b3b))

### Documentation

- **changelog:** добавлена секция "Unreleased" и описаны новые возможности и примеры отправки медиа ([80606dd](https://github.com/ProydakD/pino-telegram-transport/commit/80606ddaddd15cc2d831182592205dcbe19f821b))
- **docs:** обновлена документация по установке, использованию и конфигурации ([ab8b1a1](https://github.com/ProydakD/pino-telegram-transport/commit/ab8b1a1d8e7799a03c7f0e51ece56e50a2736826))
- **docs:** обновлена документация по установке, использованию и конфигурации ([514b0d2](https://github.com/ProydakD/pino-telegram-transport/commit/514b0d2db56241907ed154145d1f1b8aed4703f0))
- **examples:** добавлен пример кастомных ключей для медиа ([dc52a37](https://github.com/ProydakD/pino-telegram-transport/commit/dc52a37e4669a80ee4a6e0809e378b33a9f65e4a))
- **usage:** удалён обработчик onDeliveryError из примера кода ([310232b](https://github.com/ProydakD/pino-telegram-transport/commit/310232bcb7e95d92ded0b9c64774ed6b7b48e71e))

## [1.2.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.1.0...v1.2.0) (2025-09-18)

### Features

- **transport:** добавлена поддержка повторных попыток отправки с экспоненциальным бэкоффом и иконки уровней логирования ([33a626d](https://github.com/ProydakD/pino-telegram-transport/commit/33a626da252c28d1114bb2eee54704d431fb2056))

## [1.1.0](https://github.com/ProydakD/pino-telegram-transport/compare/v1.0.4...v1.1.0) (2025-09-18)

### Features

- **transport:** транспорт отключается при отсутствии botToken или chatId ([73037a3](https://github.com/ProydakD/pino-telegram-transport/commit/73037a37d3f889a4e6d3f53db88accc0c839f582))

### [1.0.4](https://github.com/ProydakD/pino-telegram-transport/compare/v1.0.3...v1.0.4) (2025-09-18)

### Chores

- **package:** имя пакета изменено на pino-telegram-logger-transport ([cd0f440](https://github.com/ProydakD/pino-telegram-transport/commit/cd0f4404a19b0c342ed9b9ecbb09bc9bf5df08b2))

### [1.0.3](https://github.com/ProydakD/pino-telegram-transport/compare/v1.0.2...v1.0.3) (2025-09-18)

### Chores

- **gitignore:** добавлено исключение для CHANGELOG.md ([b2f25ef](https://github.com/ProydakD/pino-telegram-transport/commit/b2f25efe3016e9575c9b8832bcf67e9558b58869))
- **package:** переименован пакет в pino-telegram-logger-transport и обновлены ссылки ([a23b461](https://github.com/ProydakD/pino-telegram-transport/commit/a23b461d22f8ba7323cbbf2f4bcb984b17068077))

### 1.0.2 (2025-09-18)

### Chores

- **package:** заполнены метаданные пакета и обновлён заголовок README ([e71e507](https://github.com/ProydakD/pino-telegram-transport/commit/e71e507bb7120adf6aebc2da08d59ada34534ea9))
- **repo:** initial project setup ([aefc922](https://github.com/ProydakD/pino-telegram-transport/commit/aefc9223063c214fad1d9104aa123c06113a8c8e))

### 1.0.1 (2025-09-18)

### Chores

- **package:** заполнены метаданные пакета и обновлён заголовок README ([e71e507](https://github.com/ProydakD/pino-telegram-transport/commit/e71e507bb7120adf6aebc2da08d59ada34534ea9))
- **repo:** initial project setup ([aefc922](https://github.com/ProydakD/pino-telegram-transport/commit/aefc9223063c214fad1d9104aa123c06113a8c8e))
