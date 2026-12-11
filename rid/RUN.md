# Запуск Buildly 0.1.0

Для веб-версии нужны Node.js 24 LTS, npm и браузер. Команды рассчитаны на Windows PowerShell, открытый в корне распакованного комплекта на диске D:.

## Уроки в гостевом режиме

В этом режиме можно пройти уроки и проверить начисление очков. Прогресс сохраняется в браузере. Вход по почте требует настройки сервера.

```powershell
. .\scripts\dev-env.ps1
npm --prefix apps/client ci
$env:EXPO_PUBLIC_BUILDLY_STATIC_DEMO = '1'
npm --prefix apps/client run web -- --localhost --port 8082
```

Откройте `http://localhost:8082`. Для статической веб-сборки выполните `npm --prefix apps/client run build:web`. Результат находится в `apps/client/dist`.

## Вход по почте и прогресс аккаунта

1. Создайте приватные файлы `.env`, `apps/api/.env` и `apps/api/.env.migrate` на основе соответствующих файлов `.example`. Для первого локального запуска PostgreSQL через Docker Compose задайте `BUILDLY_DB_PASSWORD` и `BUILDLY_DB_APP_PASSWORD` в корневом `.env`. Данные контейнера на этом компьютере размещайте на D:.
2. Запустите PostgreSQL через `docker compose up -d postgres`. В `apps/api/.env.migrate` укажите URL с правами администратора для баз `buildly` и `buildly_progress`, а также отдельный пароль `BUILDLY_PROGRESS_DB_PASSWORD` длиной от 24 символов. Для конфигурации из `compose.yaml` используется адрес `127.0.0.1:5432`.
3. Установите зависимости и примените миграции.

```powershell
. .\scripts\dev-env.ps1
npm --prefix apps/api ci
npm --prefix apps/api run db:migrate
npm --prefix apps/api run db:provision:progress
npm --prefix apps/api run db:migrate:progress
```

4. В `apps/api/.env` укажите `DATABASE_URL` для роли `buildly_app` и `BUILDLY_PROGRESS_DATABASE_URL` для роли `buildly_progress_app`. Для локального HTTP задайте `BUILDLY_AUTH_ORIGIN=http://localhost:8082`, `BUILDLY_AUTH_ALLOW_HTTP_LOCAL=1` и `BUILDLY_AUTH_OTP_SECRET` в виде 32 случайных байт, записанных 64 шестнадцатеричными символами.
5. Для доставки кодов укажите реквизиты SMTP и выполните `npm --prefix apps/api run check:smtp`. Для запуска сервера без отправки писем установите `BUILDLY_SMTP_DISABLED_LOCAL=1`. Запустите API через `npm --prefix apps/api run start:auth`.
6. В отдельном окне PowerShell запустите клиент из корня комплекта.

```powershell
. .\scripts\dev-env.ps1
Remove-Item Env:EXPO_PUBLIC_BUILDLY_STATIC_DEMO -ErrorAction SilentlyContinue
npm --prefix apps/client run web -- --localhost --port 8082
```

## Помощник

Для живых ответов настройте в `apps/api/.env` `ZVENOAI_API_KEY`, случайный `BUILDLY_ASSISTANT_CODE` длиной от 24 символов и `BUILDLY_WEB_ORIGIN=http://localhost:8082`. Запустите сервер командой `node --env-file=apps/api/.env apps/api/assistant.ts`. При необходимости перезапустите Expo Web, чтобы локальный прокси прочитал настройки.

## Проверки

После установки зависимостей клиента и API выполните из корня комплекта:

```powershell
. .\scripts\dev-env.ps1
npm --prefix apps/client run lint
npm --prefix apps/client run typecheck
npm --prefix apps/api run typecheck
node --test apps/api/*.test.ts apps/client/tests/*.test.ts apps/client/tests/*.test.cjs
```
