# Первый сервер Buildly

## Заказ

FirstVDS, Россия, готовый тариф «Старт SSD» на один месяц. Базовые параметры — 1 vCPU, 2 ГБ RAM, 40 ГБ SSD и один IPv4. С 1 декабря 2026 базовая цена составляет 729 ₽ в месяц. В корзине проверить наличие и итоговую стоимость. Выбрать Ubuntu 24.04 LTS x64, если доступна, и добавить публичный SSH-ключ. Caddy, Node.js и Docker не требуют платной панели. Для активации в день заказа подтвердить телефон, выбрать онлайн-оплату и до оплаты уточнить наличие тарифа и срок активации. [Тарифы FirstVDS](https://firstvds.ru/docs/tariffs.html) · [Цена](https://firstvds.ru/blog/izmenenie-cen-na-virtualnye-servery-i-uslugi-1-dekabrya-2026-i-1-yanvarya-2027-goda) · [Активация](https://firstvds.ru/technology/faq/start)

## Подготовка VPS до подключения домена

Для переноса сборки и исходников достаточно SSH. Если рабочая ветка ещё не отправлена на GitHub, использовать Git-архив нужного коммита и отдельный архив `apps/client/dist`. Загружать их по SCP во временный каталог пользователя. На VPS можно развернуть PostgreSQL, выполнить миграцию и проверить БД на loopback. Учебный прогресс в браузере хранится локально и в эти архивы не входит.

### Перенос из Windows при нестабильном SSH

Подготовить обычный web-экспорт и Git-архив одного коммита, объединить их в `buildly-stage-<rev>.tar.gz` и записать SHA-256. В архив входят исходники и сборка, а секреты остаются в приватном окружении. Из Windows Terminal проверить SSH с теми же параметрами в двух сетевых режимах. Хранить проверенный отпечаток в `D:\Development\Buildly-cache\ssh\known_hosts`.

```powershell
$sshDir = 'D:\Development\Buildly-cache\ssh'
$sshOpts = @('-o','StrictHostKeyChecking=yes','-o','IdentitiesOnly=yes',
             '-o',"UserKnownHostsFile=$sshDir\known_hosts",'-i',"$sshDir\buildly_firstvds")
ssh @sshOpts root@92.63.100.15 hostname
$archive = 'D:\Development\Buildly\.expo\deploy\buildly-stage-<rev>.tar.gz'
scp @sshOpts $archive root@92.63.100.15:/root/
```

Сверить `sha256sum /root/buildly-stage-<rev>.tar.gz` с локальным `Get-FileHash` перед распаковкой. Загрузка архива — отдельный шаг до запуска служб.

Публичный вход по почте включать после настройки постоянного HTTPS-адреса и подтверждения домена отправителя в Postbox. Для предварительного просмотра можно использовать SSH-туннель к веб-серверу на loopback.

## DNS Buildly и запуск PostgreSQL на FirstVDS

В панели Atnames для `buildly-online.ru` выбрать «Сайт на хостинге», ввести IPv4 `92.63.100.15` и сохранить. Для исходного запуска использовать корневой домен. Если включить `www`, добавить его в Caddy как редирект на основной адрес. DNS-серверы регистратора можно оставить. Проверить A-запись через `Resolve-DnsName buildly-online.ru -Type A`. Caddy получит сертификат, когда домен разрешается на VPS и снаружи доступны 80/443. [Автоматический HTTPS в Caddy](https://caddyserver.com/docs/automatic-https)

Для релиза `/srv/buildly/releases/c933a2d` передать сценарий `deploy/prepare-firstvds-db.sh` через SSH из Windows Terminal. Он устанавливает Docker и Compose из репозитория Ubuntu при отсутствии Docker, повторно использует `/srv/buildly/.env` и запускает PostgreSQL под проектом Compose `buildly`. Пароли создаются на VPS и не выводятся. Перед созданием новых паролей сценарий проверяет, не существует ли том базы. Результат `BUILDLY_POSTGRES_READY` означает, что контейнер принимает подключения. Node.js и Caddy выводятся отдельно. После этой проверки передать `deploy/prepare-firstvds-runtime.sh` с тем же путём релиза. Сценарий устанавливает Node.js 24.24.0 из официального архива с закреплённой SHA-256 и Caddy из репозитория Ubuntu, если они отсутствуют. Он создаёт приватный `.env.migrate` из существующего секрета владельца БД, ставит зависимости API и применяет миграции. Результат `BUILDLY_RUNTIME_READY` подтверждает этот этап. Публичный Caddyfile, env API и SMTP настраиваются отдельно. [Пакеты Docker для Ubuntu 24.04](https://packages.ubuntu.com/search?keywords=docker&suite=noble)

Для первой публикации брать `deploy/Caddyfile.example` из релиза, заменить `buildly.example` на `buildly-online.ru` и указать корень `/srv/buildly/releases/c933a2d/apps/client/dist`. Проверить конфигурацию через `caddy validate`, затем запустить или перезагрузить службу. Для API указывать `BUILDLY_AUTH_ORIGIN=https://buildly-online.ru`. Для Яндекс ID Redirect URI — `https://buildly-online.ru/api/auth/yandex/callback`. Почтовый домен подтвердить отдельно в Postbox.

### Текущий FirstVDS: существующий Nginx

На VPS порт 80 занят штатным Nginx. Caddy установлен, но его запуск останавливается с `address already in use`. Использовать отдельный виртуальный хост `deploy/nginx-buildly-firstvds.conf` через `/etc/nginx/conf.d` и проверять `nginx -t` до reload. Конфигурация адресует сборку релиза `c933a2d` и передаёт `/api/auth/*` на 127.0.0.1:8788. До запуска API запросы входа недоступны. После делегирования DNS и появления верной A-записи получить сертификат для основного домена через имеющийся Nginx. Существующие службы и их конфигурации не переключаются на Caddy.

### Включение HTTPS и почты на текущем FirstVDS

Сценарий `deploy/prepare-firstvds-auth.sh` устанавливает Certbot с плагином Nginx и готовит службу `buildly-auth`. Учётные данные хранятся в `/etc/buildly/auth.env` с правами 0640 и доступом сервисной группы. При первом запуске сценарий берёт пароль ограниченной роли из `/srv/buildly/.env` и создаёт секрет одноразовых кодов. Существующий env он сохраняет. Подготовка не включает API.

На FirstVDS сертификат для `buildly-online.ru` выпущен через `certbot certonly --webroot -w /srv/buildly/releases/c933a2d/apps/client/dist -d buildly-online.ru`. Установлен `deploy/nginx-buildly-firstvds.conf`, который обслуживает HTTPS и перенаправляет HTTP, сохраняя HTTP-маршрут ACME. Таймер Certbot продлевает сертификат, хук `/etc/letsencrypt/renewal-hooks/deploy/buildly-nginx` проверяет и перезагружает Nginx после продления сертификата Buildly. При смене release обновить webroot в Nginx и настройках продления вместе. Проверка: `certbot renew --cert-name buildly-online.ru --dry-run`. [Certbot для Nginx](https://certbot.eff.org/instructions?os=snap&ws=nginx)

После подтверждения отправителя внести `BUILDLY_SMTP_FROM`, `BUILDLY_SMTP_USER` и `BUILDLY_SMTP_PASSWORD` в `/etc/buildly/auth.env`. Из `/srv/buildly/releases/c933a2d/apps/api` выполнить `sudo -u buildly /usr/local/bin/node --env-file=/etc/buildly/auth.env auth/check-smtp.ts`. При успехе запустить `sudo systemctl enable --now buildly-auth`, проверить `https://buildly-online.ru/api/auth/me` и запросить код в интерфейсе. Факт доставки подтверждается только получением и успешным вводом реального кода.

## Развёртывание после получения VPS

1. Создать пользователя `buildly` для сервиса. Установить Node.js 24 LTS, Docker с Compose и Caddy. Открыть SSH и порты 80/443. PostgreSQL и Node.js остаются на loopback.
2. Разместить код в `/srv/buildly`. Собрать обычный статический экспорт через `npm ci` и `npm run build:web` в `apps/client`. Для VPS нужен экспорт в корне домена без префикса GitHub Pages. Сборку можно выполнить заранее и перенести только `dist`.
3. Скопировать образцы `.env.example`, `apps/api/.env.example` и `apps/api/.env.migrate.example` в `.env`, `apps/api/.env` и `apps/api/.env.migrate` соответственно. Ограничить права на файлы. Сгенерировать три независимых секрета командой `openssl rand -hex 32` для `BUILDLY_DB_PASSWORD` (владелец базы), `BUILDLY_DB_APP_PASSWORD` (роль API) и `BUILDLY_AUTH_OTP_SECRET` (коды). Оба пароля БД внести в корневой `.env`. В `.env.migrate` указать `DATABASE_URL=postgresql://buildly:<пароль владельца>@127.0.0.1:5432/buildly`. В `apps/api/.env` указать `DATABASE_URL=postgresql://buildly_app:<пароль роли API>@127.0.0.1:5432/buildly` и `BUILDLY_AUTH_ORIGIN=https://<домен>`. Доступ к `.env.migrate` и корневому `.env` нужен администратору, служба API читает свой `.env`.
4. Из корня запустить `docker compose up -d --wait postgres`. В `apps/api` выполнить `npm ci --omit=dev` и `npm run db:migrate` после настройки env. Compose при первом запуске пустого тома создаёт роль `buildly_app`. Миграция создаёт таблицы пользователей, одноразовых кодов и сессий и выдаёт роли API права на нужные операции.
5. В Postbox подтвердить домен отправителя. Для сервисного аккаунта с ролью `postbox.sender` создать API-ключ с областью `yc.postbox.send`. В приватном `apps/api/.env` указать `BUILDLY_SMTP_FROM` на подтверждённом домене, `BUILDLY_SMTP_HOST=postbox.cloud.yandex.net`, `BUILDLY_SMTP_USER` (идентификатор ключа) и `BUILDLY_SMTP_PASSWORD` (секретную часть ключа). Использовать STARTTLS на 587 или TLS на 465. Из `apps/api` выполнить `npm run check:smtp`. Команда проверяет соединение, TLS и авторизацию, затем выводит результат без секрета или текста ответа SMTP. Доставка письма проверяется в шаге 7. [Отправка из Postbox](https://yandex.cloud/ru/docs/postbox/operations/send-email)
6. Проверить `npm run start:auth` в `apps/api`. Для постоянного запуска использовать образец `deploy/buildly-auth.service`. Настроить A-запись домена на IPv4 и установить `deploy/Caddyfile.example` с реальным доменом. Caddy публикует только `/api/auth/*` и web-артефакт. [HTTPS в Caddy](https://caddyserver.com/docs/quick-starts/https)
7. Проверить HTTPS и запрос `GET /api/auth/me`. До приглашения пользователей открыть `/sign-in`, запросить код, проверить получение письма, подтвердить код, обновить страницу и завершить сессию. Настроить отдельную резервную копию PostgreSQL и тест восстановления.

Локальный флаг `BUILDLY_SMTP_DISABLED_LOCAL=1` допускается только при явно разрешённом HTTP на loopback. У production-конфигурации с HTTPS этот флаг должен быть выключен. Для локальной проверки без SMTP см. README.

## Бесплатный ИИ на FirstVDS

Для загруженного архива `buildly-stage-941cf22.tar.gz` запустить из локального PowerShell сценарий `deploy/activate-firstvds-assistant.sh` через SSH. Он сверяет SHA-256, проверяет живой ответ `openrouter/free` с VPS, запускает отдельную службу и проверяет HTTPS-маршруты. Изменения Nginx и новая служба откатываются при сбое проверки. Auth и HTTP webroot ACME сохраняются. Маркер `BUILDLY_ASSISTANT_HTTPS_READY` подтверждает проверку HTTPS и отказ анонимному запросу. Живой ответ через интерфейс проверяется отдельно в существующей сессии Buildly.

Если сценарий остановился на `ZVENO_FREE_FAILED HTTP_401`, создать активный ключ в кабинете ZvenoAI и запустить сценарий с флагом `--replace-key` через SSH с терминалом (`-t`). Сценарий запрашивает ключ на сервере скрытым вводом, проверяет его на бесплатном маршруте и атомарно заменяет `/etc/buildly/assistant.env` после успешного ответа. Уже загруженный архив используется повторно. Баланс для бесплатного маршрута можно оставить нулевым. [Коды ошибок ZvenoAI](https://zveno.ai/docs/guides/error-handling)

При `HTTP_200 EMPTY_CONTENT` или `HTTP_200 RESPONSE_ERROR` диагностический запрос завершился без текста. Обновлённый сценарий отключает рассуждения, задаёт лимит генерации 800 токенов и печатает только категорию ошибки и способ завершения запроса. Для повтора передать актуальный сценарий, используя уже загруженный архив. [Рассуждения в API ZvenoAI](https://zveno.ai/docs/guides/reasoning)

1. Разместить новый релиз с исходниками и Web-экспортом. Настроить симлинк `/srv/buildly/current` на этот релиз для службы помощника. Для HTTPS-сайта переключить корень приложения на новый Web-экспорт. Оставить существующий HTTP webroot ACME до согласованного изменения настроек продления.
2. Создать приватный `/etc/buildly/assistant.env` с правами 0640 и доступом сервисной группы `buildly`. Основной вариант пилота — `BUILDLY_ASSISTANT_PROVIDER=zveno` и `ZVENOAI_API_KEY`. Для бесплатного Qwen указать `BUILDLY_ASSISTANT_PROVIDER=openrouter` и `OPENROUTER_API_KEY`. Для обоих указать `BUILDLY_ASSISTANT_REQUIRE_SESSION=1`, `BUILDLY_WEB_ORIGIN=https://buildly-online.ru` и `BUILDLY_API_PORT=8787`. Секреты остаются на VPS.
3. Установить `deploy/buildly-assistant.service` в systemd, выполнить daemon-reload и запустить службу. Добавить точный маршрут `/api/assistant` в действующий HTTPS-блок Nginx по образцу из `deploy/nginx-buildly-firstvds.conf`. Проверить `nginx -t` перед reload.
4. Убедиться, что анонимный POST получает 401, затем войти и задать вопрос по уроку. Проверить объяснение на русском, подсказку и поведение при лимите 429. Для автоматического переключения задай `ZVENOAI_API_KEY` и отдельный `OPENROUTER_API_KEY` в приватном `/etc/buildly/assistant.env` и перезапусти `buildly-assistant`. Оставь `BUILDLY_ASSISTANT_PROVIDER=zveno` для основного маршрута через ZvenoAI. Оба шлюза обращаются к `openrouter/free`, поэтому у них общая зависимость от пула моделей и есть внешние квоты. Проверь ответ через чат под аккаунтом. Срабатывание резерва и подстановку учебных материалов при отказе обоих шлюзов проверяй локальными тестами `node --test apps/api/assistant-free.test.ts`.

## Серверное хранение прогресса

### Обновление до 29 уроков

Релиз `538f8bf` находится в `.expo/deploy/buildly-stage-538f8bf.tar.gz`. SHA-256 — `23ac21bdff9c2fbec912d936c21a712eea725a87cf9e266e9112ebc326c37d50`. Передать архив и актуальный `deploy/activate-firstvds-progress.sh` в `/root/`, затем из SSH выполнить:

```bash
bash /root/activate-firstvds-progress.sh 538f8bf 23ac21bdff9c2fbec912d936c21a712eea725a87cf9e266e9112ebc326c37d50 29
```

Сценарий проверяет архив и число страниц, делает приватные дампы двух баз, переключает API входа, прогресс, помощника и HTTPS-корень. При сбое после изменений он восстанавливает прежние конфигурации служб и Nginx. HTTP webroot ACME сохраняется. `BUILDLY_COURSE_29_READY` подтверждает выдачу новой карты и урока через HTTPS на VPS. После запуска открыть карту в браузере, войти и проверить переход между уроками на своём аккаунте.

### Первый запуск базы прогресса

Для подготовленного релиза e17d611 на текущем FirstVDS передать из PowerShell архив `.expo/deploy/buildly-stage-e17d611.tar.gz` и сценарий `deploy/activate-firstvds-progress.sh` в `/root/`. Запустить на VPS `bash /root/activate-firstvds-progress.sh`. Сценарий сверяет SHA-256, создаёт приватные резервные копии PostgreSQL в `/srv/buildly/backups`, готовит базу прогресса, переключает API входа и HTTPS-корень. При сбое восстанавливает прежние конфигурации API и Nginx. HTTP webroot ACME и запущенный ИИ-помощник сохраняются. Маркер `BUILDLY_PROGRESS_HTTPS_READY` завершает серверную проверку. В браузере по-прежнему нужно пройти тест на двух сессиях.

Для ручного развёртывания выполнить следующие шаги.

1. В приватном `apps/api/.env.migrate` оставить `DATABASE_URL` администратора существующего PostgreSQL. Добавить случайный `BUILDLY_PROGRESS_DB_PASSWORD` длиной от 24 символов и `BUILDLY_PROGRESS_DATABASE_URL` администратора с именем БД `buildly_progress`. Команды выполняются из нового релиза в `apps/api` после установки его зависимостей.
2. Выполнить `npm run db:provision:progress`, затем `npm run db:migrate:progress`. Первая команда создаёт отдельную БД и роль при отсутствии, повторный запуск сохраняет пароль существующей роли. Миграция выдаёт роли доступ к таблице завершений.
3. В приватном `/etc/buildly/auth.env` указать `BUILDLY_PROGRESS_DATABASE_URL` для роли `buildly_progress_app`. Перенаправить `buildly-auth.service` на новый релиз, перезапустить службу и проверить `/api/auth/me`. Действующий маршрут Nginx для `/api/auth/*` обслуживает и прогресс. Публиковать новую клиентскую сборку после проверки API, не меняя HTTP webroot ACME.
4. Проверить анонимный `GET /api/auth/progress` со статусом 401. Войти в двух браузерах в один аккаунт, пройти урок в первом и обновить профиль во втором. Повторный ответ не должен добавлять XP. Другой аккаунт должен видеть собственный прогресс. Включить `buildly_progress` в резервное копирование при публикации.

## Яндекс ID для веб-версии

1. Создать [приложение для авторизации Яндекс ID](https://oauth.yandex.ru/client/new/id/) с названием Buildly и платформой «Веб-сервисы». Указать ссылку на сайт Buildly и Redirect URI `https://<домен>/api/auth/yandex/callback`. Схема, домен и путь должны совпадать с `BUILDLY_AUTH_ORIGIN` и указанным маршрутом. Для отдельного локального OAuth-приложения можно зарегистрировать `http://localhost:8081/api/auth/yandex/callback` и явно разрешить локальный HTTP.
2. Выбрать разрешение `login:info` для получения идентификатора Яндекс ID. Доступ к почте, телефону и аватару Яндекса для привязки не нужен. При необходимости пройти верификацию приложения. [Параметры регистрации](https://yandex.ru/dev/id/doc/ru/register-auth)
3. Указать `BUILDLY_YANDEX_CLIENT_ID` и `BUILDLY_YANDEX_CLIENT_SECRET` в приватном env сервиса авторизации. Эти настройки отличаются от ключей ИИ и SMTP. Оба значения можно оставить пустыми, чтобы сохранить вход только по почте.
4. На VPS выполнить `npm run db:migrate` с ролью миграции, затем перезапустить службу авторизации. Миграция `002-yandex-id.sql` добавляет таблицу связей, существующие учётные записи и сессии сохраняются. Caddy уже передаёт `/api/auth/*` в сервис авторизации. Если включается журнал HTTP-запросов, исключить query OAuth callback из журналов и телеметрии.
5. Проверить с реальным аккаунтом: войти по почте, нажать «Подключить Яндекс ID» в аккаунте, подтвердить доступ, выйти и войти кнопкой «Войти через Яндекс ID». Отдельно проверить отмену на стороне Яндекса. Первый вход в Buildly выполняется по почте.

## API первого этапа

| Запрос | Результат |
|---|---|
| `POST /api/auth/request-code` с `{ "email": "student@example.test" }` | Отправка письма, в ответе только `challengeId` |
| `POST /api/auth/verify-code` с `{ "challengeId": "...", "code": "..." }` | Профиль и защищённая cookie |
| `GET /api/auth/me` | Текущий пользователь или `null` |
| `POST /api/auth/logout` | Отзыв сессии и удаление cookie |
| `POST /api/auth/yandex/start` | URL авторизации и временная cookie, тело `{ "mode": "link" }` или `{ "mode": "sign-in" }` |
| `GET /api/auth/yandex/callback` | Проверка OAuth, привязка или выдача сессии и возврат в Buildly |

POST-запросы отправляются с того же origin. На локальном HTTP режим включается явно через `BUILDLY_AUTH_ALLOW_HTTP_LOCAL=1` и допускает только loopback origin. Для локальной проверки указать `BUILDLY_AUTH_ORIGIN=http://localhost:8081` и оставить API на порту 8788. Запустить `npm run start:auth` в `apps/api` и `npm run web -- --localhost` в `apps/client`, открыть `http://localhost:8081/sign-in`. Использовать одинаковый origin в браузере и настройке API. Для синхронизации прогресса аккаунта требуется настроенная БД `buildly_progress`.

## Релиз 4dce74c с обязательными тестом и кодом

Из Windows PowerShell запустить подготовленный сценарий:

```powershell
& 'D:\Development\Buildly\.expo\deploy\publish-firstvds-4dce74c.ps1'
```

Сценарий загружает архив клиента и API, сверяет SHA-256 и запускает штатное переключение служб и Nginx с откатом при сбое проверок. Этот релиз не добавляет миграций. После переключения отдельная проверка проходит через HTTPS с тестовым аккаунтом `@buildly.invalid` и двумя пятиминутными сессиями. Она проверяет отказ при одном ответе, неверном тесте и неверном коде, сохранение завершения после двух верных ответов, повтор без дублей и открытие следующего урока. Письма не отправляются. Проверка оставляет запись тестового аккаунта с результатами двух заданий.

`BUILDLY_PROGRESS_HTTPS_READY` подтверждает переключение сайта и служб. `BUILDLY_ACCOUNT_PRACTICE_HTTPS_OK` подтверждает прохождение проверки аккаунта.

## Резервный ИИ на FirstVDS

Исходный релиз API `83d17f9` установлен на FirstVDS и обновлён до `b7b8f6c` в `/srv/buildly/assistant-releases/b7b8f6c`. Override службы `buildly-assistant` переключает только помощника. Клиент, авторизация, PostgreSQL и Nginx остаются на прежних конфигурациях. Проверки после переключения подтвердили HTTPS 200 для `/assistant` и `/api/auth/me`, а также HTTPS 401 для анонимного POST в `/api/assistant`.

Для включения резерва создай ключ в [настройках OpenRouter](https://openrouter.ai/settings/keys). Маршрут [openrouter/free](https://openrouter.ai/openrouter/free) выбирает бесплатные модели. Через SSH или консоль FirstVDS открой `nano /etc/buildly/assistant.env` и добавь либо обнови строку `OPENROUTER_API_KEY=`, сохраняя остальные параметры. Сохрани файл через Ctrl+O, Enter и выйди через Ctrl+X. Перезапусти службу и повтори сквозную проверку из консоли VPS:

```bash
systemctl restart buildly-assistant
curl --noproxy '*' -sS --retry 5 --retry-connrefused --retry-delay 1 --max-time 8 \
  -o /dev/null http://127.0.0.1:8787/assistant
api=$(systemctl show -p WorkingDirectory --value buildly-auth)
/usr/local/bin/node --env-file=/etc/buildly/auth.env /root/check-assistant-83d17f9.mjs "$api"
```

Проверка использует существующий служебный аккаунт `release-qa-…@buildly.invalid` и отзывает пятиминутную сессию после завершения. Признак живого ответа в HTTPS API под аккаунтом — `BUILDLY_ASSISTANT_MODEL_ANSWER_OK`. Метка `BUILDLY_ASSISTANT_COURSE_REPLY_OK` подтверждает ответ из учебных материалов при недоступности модели. При первой проверке получили `BUILDLY_ASSISTANT_QA_SESSION_OK`, `BUILDLY_ASSISTANT_GENERATION_FAILED HTTP_429` и `BUILDLY_ASSISTANT_COURSE_REPLY_OK`. На момент выкладки ключ OpenRouter отсутствовал.

После добавления ключа тест с действующей сессией получил HTTP 502. Прямые запросы из FirstVDS показали HTTP 429 от ZvenoAI с исчерпанной бесплатной квотой и HTTP 403 `Access denied by security policy` от OpenRouter. После обновления AI06 доступность учебного ответа подтверждена через HTTPS под тестовым аккаунтом (`BUILDLY_ASSISTANT_COURSE_REPLY_OK`). Для подтверждения генерации повторить проверку после восстановления доступности бесплатного маршрута.

Проверка релиза `b7b8f6c` через `/root/check-assistant-b7b8f6c.mjs` подтверждает три частых ответа с меткой курса и отдельно проверяет живую генерацию. `BUILDLY_ASSISTANT_COMMON_ANSWERS_OK` подтверждает учебные ответы, `BUILDLY_ASSISTANT_MODEL_ANSWER_OK` подтверждает генерацию. В первой проверке релиза генерация ещё вернула HTTP 502.

12 декабря 2026 года в 03:00:24 МСК повторная проверка после сброса квоты получила `BUILDLY_ASSISTANT_MODEL_ANSWER_OK` по HTTPS под QA-аккаунтом. Применённый релиз API — `b7b8f6c`.

## Веб-релиз с подкастами f06c985

Релиз от 22 декабря 2026 года был опубликован на `https://buildly-online.ru`. Статика размещена в `/srv/buildly/web-releases/f06c985/dist`. В Nginx был обновлён корень HTTPS-сайта Buildly. Для повторной загрузки и проверки этого релиза на рабочем компьютере проекта доступен сценарий:

```powershell
& 'D:\Development\Buildly\.expo\deploy\publish-firstvds-web-f06c985.ps1'
```

Команду можно выполнить из любой папки PowerShell. Сценарий находит корень проекта по собственному расположению. Затем он проверяет SHA-256 копии, загружает архив и после переключения проверяет ответы через HTTPS. При сбое возвращается прежний корень сайта. На VPS проверки подтвердили 9 страниц `/audio-lesson/`, 12 MP3 с ответом на диапазон байтов HTTP 206, HTTP 200 для `/api/auth/me` и HTTP 401 для анонимного запроса к помощнику. Снаружи страница `/audio-lesson/variables` вернула 200. Внешний запрос к MP3 из рабочего окружения прервался на TLS. Маркер успешного запуска — `BUILDLY_WEB_READY`.

## Веб-релиз с пошаговыми аудиоуроками d040076

22 декабря 2026 года на `https://buildly-online.ru` опубликована сборка Expo Web из `d040076` с девятью пошаговыми аудиоуроками и 36 новыми фрагментами. Корень HTTPS-сайта — `/srv/buildly/web-releases/d040076/dist`. Архив `.expo/deploy/buildly-web-d040076.tar.gz` имеет SHA-256 `700b8f5f071acfc9161dbc6151babdc5c7eb75af5012ecbf2a71e4eb352e104d`. API и PostgreSQL продолжают работать через существующую конфигурацию.

Для повторной выкладки на рабочем компьютере проекта:

```powershell
& 'D:\Development\Buildly\.expo\deploy\publish-firstvds-web-d040076.ps1'
```

После обрыва SSH при первой активации повторный запуск с уже загруженными файлами завершился маркером `BUILDLY_WEB_READY topics=9 audio_range=48 auth=200 assistant_guard=401`. Снаружи страница `/audio-lesson/variables` вернула HTTP 200 и побайтно совпала с локальной сборкой. Запрос первых 1024 байтов одного нового фрагмента снаружи вернул HTTP 206 и `audio/mpeg`.

При более позднем ручном повторе сообщение `connect to host ... port 22: Connection timed out` появилось до передачи файлов. Этот запуск не переключил версию сайта. Для проверки аудиоуроков с телефона начните с `/audio-lesson/variables` и проверьте наличие кнопки «К заданию».

## Единый релиз 9529a05

25 декабря 2026 года клиент, API входа и прогресса и API помощника переключены на `/srv/buildly/releases/9529a05`. В архив вошли 58 практических уроков и 9 аудиоуроков. SHA-256 архива `.expo/deploy/buildly-stage-9529a05.tar.gz` — `2d9137cce900cab7ed719fc1c463389e7e9a8663e144f867930d4eba6f938a6e`.

Сценарий `deploy/activate-firstvds-release.sh` проверяет архив, сохраняет конфигурации и дампы баз, переключает службы и HTTPS-корень и откатывает конфигурации при провале проверки. Миграции не запускаются. `deploy/check-firstvds-release.mjs` через реальный HTTPS проверяет две сессии временного аккаунта, сохранение 0 → 20 → 40 XP, повтор без начисления, раздельный прогресс уровней и ответ помощника из курса. Тестовые записи удаляются после проверки. Снаружи проверены совпадения страниц профиля и урока `javascript-reduce` с архивом сборки.

Команда PowerShell для повторной выкладки именно этой сборки из рабочего клона:

```powershell
& 'D:\Development\Buildly\.expo\deploy\publish-firstvds-9529a05.ps1'
```

## Подготовленная веб-выкладка 7ec2fe1

Сборка `7ec2fe1` включает подбор курсов, тёмную тему и новый редактор. Архив находится в `.expo/deploy/buildly-web-7ec2fe1.tar.gz`, SHA-256 — `68aedd67d0fc28da60f1bf01698e1e32572297b5fee70d60ca451571a8db2935`. Изменения относятся к клиенту, обе службы API используют релиз `9529a05`.

```powershell
& 'D:\Development\Buildly\.expo\deploy\publish-firstvds-web-7ec2fe1.ps1'
```

Сценарий загружает архив и переключает HTTPS-корень. При провале проверки восстанавливает прежний корень. Проверяет новые страницы, 48 MP3 и сохранение прогресса через HTTPS. Выкладка подтверждена, когда виден маркер `BUILDLY_WEB_READY`. На 29 декабря новый релиз снаружи ещё не подтверждён: SSH обрывался, а публичная страница `/onboarding` совпала с `9529a05`.
