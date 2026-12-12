# Запуск Buildly 0.1.0 из архива

Архив `Buildly-0.1.0-code-only-b7b8f6c.zip` содержит исходники веб-версии Buildly из коммита `b7b8f6c`. Инструкция подходит для Windows, macOS и Linux. Для запуска из исходников нужны Node.js 24, npm и браузер. На телефоне или планшете можно открыть [веб-версию Buildly](https://buildly-online.ru/); этот архив предназначен для запуска из исходников на компьютере. 29 уроков можно запустить без PostgreSQL и SMTP. Эти сервисы нужны для входа и синхронизации прогресса.

## 1. Распакуйте архив

Распакуйте ZIP в любую папку, где у вас есть права записи. Откройте терминал в распакованной папке `Buildly-0.1.0`, где видны каталоги `apps` и `scripts`. На Windows используйте PowerShell, на macOS и Linux — Bash или Zsh. Все команды, если не указано иначе, выполняются из этой папки.

```text
node --version
npm --version
```

## 2. Быстрый запуск уроков

```text
npm --prefix apps/client ci
```

Перед запуском включите гостевой режим в текущем терминале.

**Windows PowerShell**

```powershell
$env:EXPO_PUBLIC_BUILDLY_STATIC_DEMO = '1'
```

**macOS и Linux (Bash или Zsh)**

```bash
export EXPO_PUBLIC_BUILDLY_STATIC_DEMO=1
```

Запустите Expo Web той же командой на любой из трёх платформ:

```text
npm --prefix apps/client run web -- --localhost --port 8082
```

Откройте [http://localhost:8082](http://localhost:8082). В гостевом режиме доступны дорожка из 29 уроков JavaScript, тесты, задания с кодом и начисление XP. Прогресс хранится в браузере.

Для статической сборки выполните `npm --prefix apps/client run build:web` в терминале с тем же флагом гостевого режима. Если Expo ещё работает в этом окне, сначала остановите его через **Ctrl+C**. Файлы появятся в `apps/client/dist`. Для проверки через браузер используйте команду запуска выше.

## 3. Вход по почте и прогресс аккаунта

Понадобятся PostgreSQL и SMTP. Ниже показан запуск PostgreSQL через Docker Compose v2. Если PostgreSQL уже работает на 5432, для новой копии выберите свободный порт в `compose.yaml` и используйте его в строках подключения.

1. В корне проекта создайте конфигурацию. При наличии рабочего файла сохраните его содержимое и перенесите в него нужные параметры из шаблона.

   | Шаблон | Локальный файл |
   |---|---|
   | `.env.example` | `.env` |
   | `apps/api/.env.example` | `apps/api/.env` |
   | `apps/api/.env.migrate.example` | `apps/api/.env.migrate` |

   ```text
   npm --prefix apps/api ci
   ```

2. В корневом `.env` задайте разные пароли `BUILDLY_DB_PASSWORD` для администратора и `BUILDLY_DB_APP_PASSWORD` для API. Для каждого пароля, включая пароль роли прогресса на следующем шаге, можно один раз выполнить `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` и сохранить результат в соответствующем локальном файле. Запустите БД:

   ```text
   docker compose up -d --wait postgres
   ```

3. Заполните `apps/api/.env.migrate`. Замените обозначения в угловых скобках своими значениями.

   ```dotenv
   DATABASE_URL=postgresql://buildly:<пароль-администратора>@127.0.0.1:5432/buildly
   BUILDLY_PROGRESS_DATABASE_URL=postgresql://buildly:<пароль-администратора>@127.0.0.1:5432/buildly_progress
   BUILDLY_PROGRESS_DB_PASSWORD=<новый-пароль-роли-прогресса-от-24-символов>
   ```

   ```text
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

   ```text
   npm --prefix apps/api run check:smtp
   npm --prefix apps/api run start:auth
   ```

   Для проверки запуска API без почтового сервиса задайте `BUILDLY_SMTP_DISABLED_LOCAL=1`. В этом режиме коды по почте не отправляются.

5. Остановите гостевой Expo через **Ctrl+C**. Если снова используете то же окно, отключите гостевой режим.

   **Windows PowerShell**

   ```powershell
   Remove-Item Env:EXPO_PUBLIC_BUILDLY_STATIC_DEMO -ErrorAction SilentlyContinue
   ```

   **macOS и Linux (Bash или Zsh)**

   ```bash
   unset EXPO_PUBLIC_BUILDLY_STATIC_DEMO
   ```

   Оставьте API в отдельном терминале и запустите клиент из корня проекта:

   ```text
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

В отдельном терминале из корня проекта запустите:

```text
node --env-file=apps/api/.env apps/api/assistant.ts
```

Откройте [помощника](http://localhost:8082/assistant). Локальный прокси Expo берёт секрет из `apps/api/.env`. В чате вводится только вопрос. Если Expo уже был открыт в гостевом режиме, запустите его заново по команде из шага 5.

## 5. Проверки и частые ошибки

После установки зависимостей клиента и API:

```text
npm --prefix apps/client run lint
npm --prefix apps/client run typecheck
npm --prefix apps/api run typecheck
node --test apps/api/*.test.ts apps/client/tests/*.test.ts apps/client/tests/*.test.cjs
```

- Если открывается старая версия, остановите прежний Expo и запустите команду из распакованной папки с флагом `--clear`.
- Если порт 8082 занят, выберите свободный порт, например 8083. Для входа и помощника укажите тот же адрес в `BUILDLY_AUTH_ORIGIN` и `BUILDLY_WEB_ORIGIN`, затем перезапустите службы.
- Если вводите URL базы с паролем, содержащим специальные символы, закодируйте пароль для URL или используйте шестнадцатеричные пароли из примера.
