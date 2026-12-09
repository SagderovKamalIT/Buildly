# Buildly

Buildly — игровая EdTech-платформа для формирования привычки обучения через ежедневные практики по 3–5 минут. Первый продукт — изучение программирования.

Автор: Камал Сагдеров. Репозиторий: https://github.com/SagderovKamalIT/Buildly

## Что работает в 0.1.0

- Вступление, приветствие и выбор курса по Figma. Доступен JavaScript для новичков. Главная показывает карточку «Твой старт».
- Карта JavaScript с девятью отдельными заданиями. В каждом есть пример кода, варианты ответа и подсказка. После правильного ответа открываются экран успеха и разбор.
- В «Достижениях» видны завершённые уроки, полученные награды и текущая серия. Календарь учитывает даты первых правильных ответов.
- За первое правильное решение начисляется 20 XP. Прогресс сохраняется локально. Главная и кнопка «Следующий урок» открывают первый незавершённый урок. После завершения курса карту можно использовать для повторения.
- В профиле видны XP, доля пройденного курса и цель. Имя можно изменить кнопкой «Редактировать». Оно сохраняется в текущем браузере или на устройстве.
- «Помощник» передаёт серверу вопрос, контекст урока и выбранный ответ. Для живых ответов нужна серверная конфигурация из раздела ниже.

Проверки и ограничения описаны в [PROJECT_STATE.md](docs/PROJECT_STATE.md). История изменений находится в [CHANGELOG.md](docs/CHANGELOG.md).

## Платформы
Android, iOS и адаптивная веб-версия для ПК и мобильных браузеров. Отдельные нативные приложения Windows/macOS не входят в MVP.

## Документация
- [AGENTS.md](AGENTS.md) — обязательный регламент Codex.
- [PRODUCT.md](docs/PRODUCT.md) — требования и границы MVP.
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — технические решения.
- [PROJECT_STATE.md](docs/PROJECT_STATE.md) — актуальное состояние и следующая задача.
- [CHANGELOG.md](docs/CHANGELOG.md) — журнал изменений.

## Рабочий процесс Codex

После каждого логически завершённого изменения Codex обновляет `docs/PROJECT_STATE.md` и добавляет запись в `docs/CHANGELOG.md`. Когда меняются функции или команды запуска, он также обновляет README и соответствующие документы. Перед коммитом Codex запускает релевантные проверки, проверяет diff и фиксирует код, тесты и документацию одним Conventional Commit в рабочей ветке. Затем отправляет коммит в GitHub, если доступна авторизация и push разрешён для этой задачи. Результаты проверок и блокеры фиксируются по факту.

## Запуск
Клиент находится в `apps/client`. Для запуска клиента и сервера ИИ используй Node.js 24 LTS и npm. На Windows открой PowerShell в `D:\Development\Buildly` и выполни `. .\scripts\dev-env.ps1`. Скрипт задаёт пути только для текущей сессии. npm использует `D:\npm-cache`, временные файлы и кеши инструментов находятся в `D:\Development\Buildly-cache`.

```sh
cd apps/client
npm ci
npm run web
```

Запускай команды npm из `apps/client`, где находятся `package.json` и `package-lock.json`. `npm run web` использует установленный в клиенте Expo. Запуск `npx expo` из корня может инициировать отдельную временную установку Expo.

- `npm start` запускает Metro для подключения устройства через совместимый клиент Expo.
- `npm run android` открывает приложение на подключённом Android-устройстве или эмуляторе.
- `npm run ios` открывает приложение в iOS Simulator на macOS.
- `npm run lint`, `npm run typecheck` и `npm run build:web` проверяют клиент и собирают статический сайт в `dist/`.

## GitHub Pages

Ожидаемый адрес демонстрации после первого деплоя — [sagderovkamalit.github.io/Buildly/](https://sagderovkamalit.github.io/Buildly/). Workflow `.github/workflows/pages.yml` запускает проверки и собирает сайт после push в `feature/rid-mvp`. В GitHub в [Settings → Pages](https://github.com/SagderovKamalIT/Buildly/settings/pages) для **Source** нужно выбрать **GitHub Actions**. Если окружение `github-pages` ограничивает ветки, разреши в нём `feature/rid-mvp`.

Для проверки артефакта на своей машине выполни `npm run build:pages` из `apps/client`. Результат находится в `dist/pages` и использует префикс `/Buildly`. Для обычного локального запуска используй `npm run web`.

GitHub Pages размещает статический клиент. Для помощника нужен отдельный HTTPS-шлюз с аутентификацией пользователей и серверной передачей кода Buildly. После развёртывания шлюза укажи его адрес в репозиторной переменной `BUILDLY_ASSISTANT_URL`. Клиент отправляет браузерные credentials, а шлюз разрешает origin `https://sagderovkamalit.github.io`. Ключ Яндекса и код Buildly хранятся на серверной стороне.

## ИИ-ассистент

Помощник использует **DeepSeek V4.1 Flash через Yandex AI Studio**. Создай сервисный аккаунт с ролью `ai.languageModels.user` и API-ключ с областью `yc.ai.foundationModels.execute`. [Инструкция Yandex AI Studio](https://aistudio.yandex.ru/ru/docs/ai-studio/operations/generation/create-prompt).

Скопируй `apps/api/.env.example` в `apps/api/.env`. Заполни `YANDEX_API_KEY`, `YANDEX_FOLDER_ID` и секретный случайный `BUILDLY_ASSISTANT_CODE` длиной от 24 символов. `YANDEX_MODEL` по умолчанию равен `deepseek-v4.1-flash`. Для сравнения с Qwen можно указать `qwen3.6-35b-a3b`. Из корня репозитория запусти:

```sh
node --env-file=apps/api/.env apps/api/assistant.ts
```

В другом PowerShell запусти Expo Web через `npm run web -- --localhost` и открой `http://localhost:8081/assistant`. Локальный прокси Metro читает код из `apps/api/.env` и передаёт его серверу на порту 8787. Пользователь вводит только вопрос. `EXPO_PUBLIC_ASSISTANT_URL` предназначен для внешнего HTTPS-шлюза.

Endpoint слушает loopback. Для внешнего доступа используй защищённый шлюз, описанный в разделе GitHub Pages. Для живой проверки открой урок «Переменные», нажми «Спросить ИИ» и спроси: «Почему после нового присваивания вывод меняется?» Проверь, что ответ учитывает пример урока. Запросы оплачиваются по [тарифам Yandex AI Studio](https://aistudio.yandex.ru/ru/docs/ai-studio/pricing).

## Проверки и комплект РИД

Из корня репозитория запусти `node --test apps/client/tests/*.test.ts apps/api/*.test.ts`. Описание исходных текстов и функций находится в [rid/README.md](rid/README.md).

## Дизайн
Исходные материалы: Buildly.pdf, презентация акселератора и оригинальный макет Figma. Добавить разрешенные к публикации экспортированные экраны и ассеты в design/. Не публиковать персональные данные из презентаций.
