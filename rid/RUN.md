# Запуск Buildly 0.1.0 из архива

Архив `Buildly-0.1.0-code-only-b7b8f6c.zip` содержит исходники веб-версии Buildly из коммита `b7b8f6c`. Команды рассчитаны на Windows PowerShell, Node.js 24 LTS и npm. 29 уроков можно запустить без PostgreSQL и SMTP. Эти сервисы нужны для входа и синхронизации прогресса.

## 1. Распакуйте архив

Распакуйте ZIP на диск D: и откройте PowerShell в папке `Buildly-0.1.0`, где видны каталоги `apps` и `scripts`. Если архив сохранён в папке комплекта, это можно сделать так:

```powershell
Expand-Archive -LiteralPath 'D:\Development\Buildly-rid\Buildly-0.1.0-code-only-b7b8f6c.zip' -DestinationPath 'D:\Development\Buildly-run'
Set-Location 'D:\Development\Buildly-run\Buildly-0.1.0'
. .\scripts\dev-env.ps1
node --version
npm --version
```

Скрипт настраивает временные файлы и кеши на D: для текущего окна. Выполняйте `. .\scripts\dev-env.ps1` в каждом новом окне из папки распакованного проекта.

## 2. Быстрый запуск уроков

```powershell
npm --prefix apps/client ci
$env:EXPO_PUBLIC_BUILDLY_STATIC_DEMO = '1'
npm --prefix apps/client run web -- --localhost --port 8082
```

Откройте [http://localhost:8082](http://localhost:8082). В гостевом режиме доступны дорожка из 29 уроков JavaScript, тесты, задания с кодом и начисление XP. Прогресс хранится в браузере.

Для статической сборки выполните `npm --prefix apps/client run build:web` в отдельном окне, где также задано `EXPO_PUBLIC_BUILDLY_STATIC_DEMO=1`. Файлы появятся в `apps/client/dist`. Для проверки через браузер используйте команду запуска выше.

## 3. Вход по почте и прогресс аккаунта

Понадобятся PostgreSQL и SMTP. Ниже показан запуск PostgreSQL через Docker Compose v2. Перед стартом убедитесь, что хранилище Docker Desktop размещено на D:. Если у вас уже есть PostgreSQL на порту 5432, для новой копии используйте свободный порт или отдельные базы на существующем сервере.

1. В новом PowerShell из корня проекта примените настройки D: и создайте файлы конфигурации, если их ещё нет.

   ```powershell
   . .\scripts\dev-env.ps1
   if (!(Test-Path .env)) { Copy-Item .env.example .env }
   if (!(Test-Path apps/api/.env)) { Copy-Item apps/api/.env.example apps/api/.env }
   if (!(Test-Path apps/api/.env.migrate)) { Copy-Item apps/api/.env.migrate.example apps/api/.env.migrate }
   npm --prefix apps/api ci
   ```

2. В корневом `.env` задайте разные пароли `BUILDLY_DB_PASSWORD` для администратора и `BUILDLY_DB_APP_PASSWORD` для API. Для каждого пароля, включая пароль роли прогресса на следующем шаге, можно один раз выполнить `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` и сохранить результат в соответствующем локальном файле. Запустите БД:

   ```powershell
   docker compose up -d --wait postgres
   ```

3. Заполните `apps/api/.env.migrate`. Замените обозначения в угловых скобках своими значениями.

   ```dotenv
   DATABASE_URL=postgresql://buildly:<пароль-администратора>@127.0.0.1:5432/buildly
   BUILDLY_PROGRESS_DATABASE_URL=postgresql://buildly:<пароль-администратора>@127.0.0.1:5432/buildly_progress
   BUILDLY_PROGRESS_DB_PASSWORD=<новый-пароль-роли-прогресса-от-24-символов>
   ```

   ```powershell
   npm --prefix apps/api run db:migrate
   npm --prefix apps/api run db:provision:progress
   npm --prefix apps/api run db:migrate:progress
   ```

4. Заполните `apps/api/.env`. Для секрета кодов сгенерируйте ещё одно значение командой из шага 2.

   ```dotenv
   DATABASE_URL=postgresql://buildly_app:<пароль-API>@127.0.0.1:5432/buildly
   BUILDLY_PROGRESS_DATABASE_URL=postgresql://buildly_progress_app:<пароль-роли-прогресса>@127.0.0.1:5432/buildly_progress
   BUILDLY_AUTH_ORIGIN=http://localhost:8082
   BUILDLY_AUTH_ALLOW_HTTP_LOCAL=1
   BUILDLY_AUTH_OTP_SECRET=<64-шестнадцатеричных-символа>
   BUILDLY_AUTH_PORT=8788
   BUILDLY_SMTP_DISABLED_LOCAL=0
   BUILDLY_SMTP_HOST=<адрес-SMTP>
   BUILDLY_SMTP_PORT=587
   BUILDLY_SMTP_FROM=<адрес-отправителя>
   BUILDLY_SMTP_USER=<логин-SMTP>
   BUILDLY_SMTP_PASSWORD=<секрет-SMTP>
   ```

   Укажите параметры SMTP своего сервиса, включая подтверждённый адрес отправителя. Проверьте соединение и оставьте API работать в этом окне:

   ```powershell
   npm --prefix apps/api run check:smtp
   npm --prefix apps/api run start:auth
   ```

   Для проверки запуска API без почтового сервиса задайте `BUILDLY_SMTP_DISABLED_LOCAL=1`. В этом режиме коды по почте не отправляются.

5. Остановите гостевой Expo через **Ctrl+C**. В другом PowerShell из корня проекта запустите клиент:

   ```powershell
   . .\scripts\dev-env.ps1
   Remove-Item Env:EXPO_PUBLIC_BUILDLY_STATIC_DEMO -ErrorAction SilentlyContinue
   npm --prefix apps/client run web -- --localhost --port 8082
   ```

   Откройте [экран входа](http://localhost:8082/sign-in), запросите код и пройдите урок. После входа завершения сохраняются в PostgreSQL.

## 4. ИИ-помощник

Помощника можно запустить отдельно от PostgreSQL. Используйте обычный запуск Expo из шага 5. В `apps/api/.env` добавьте или измените настройки:

```dotenv
BUILDLY_ASSISTANT_PROVIDER=zveno
BUILDLY_ASSISTANT_REQUIRE_SESSION=0
BUILDLY_ASSISTANT_CODE=<случайный-локальный-секрет-от-24-символов>
BUILDLY_WEB_ORIGIN=http://localhost:8082
BUILDLY_API_PORT=8787
ZVENOAI_API_KEY=
OPENROUTER_API_KEY=
```

Для генерации укажите хотя бы один ключ. С двумя ключами сервер может переключаться между бесплатными шлюзами. При пустых ключах можно проверить встроенный ответ на вопрос «Как работают массивы?». Пароли и ключи храните в локальных `.env`.

В отдельном PowerShell из корня проекта запустите:

```powershell
. .\scripts\dev-env.ps1
node --env-file=apps/api/.env apps/api/assistant.ts
```

Откройте [помощника](http://localhost:8082/assistant). Локальный прокси Expo берёт секрет из `apps/api/.env`. В чате вводится только вопрос. Если Expo уже был открыт в гостевом режиме, запустите его заново по команде из шага 5.

## 5. Проверки и частые ошибки

После установки зависимостей клиента и API:

```powershell
npm --prefix apps/client run lint
npm --prefix apps/client run typecheck
npm --prefix apps/api run typecheck
node --test apps/api/*.test.ts apps/client/tests/*.test.ts apps/client/tests/*.test.cjs
```

- Если открывается старая версия, остановите прежний Expo и запустите команду из распакованной папки с флагом `--clear`.
- Если порт 8082 занят, выберите свободный порт, например 8083. Для входа и помощника укажите тот же адрес в `BUILDLY_AUTH_ORIGIN` и `BUILDLY_WEB_ORIGIN`, затем перезапустите службы.
- Если вводите URL базы с паролем, содержащим специальные символы, закодируйте пароль для URL или используйте шестнадцатеричные пароли из примера.
