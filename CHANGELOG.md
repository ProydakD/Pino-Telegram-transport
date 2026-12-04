# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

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
