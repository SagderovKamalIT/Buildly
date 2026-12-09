# Buildly

Buildly — игровая EdTech-платформа для формирования привычки обучения через ежедневные практики по 3–5 минут. Первый продукт — изучение программирования.

Автор: Камал Сагдеров. Репозиторий: https://github.com/SagderovKamalIT/Buildly

## Платформы
Android, iOS и адаптивная веб-версия для ПК и мобильных браузеров. Отдельные нативные приложения Windows/macOS не входят в MVP.

## Документация
- [AGENTS.md](AGENTS.md) — обязательный регламент Codex.
- [PRODUCT.md](docs/PRODUCT.md) — требования и границы MVP.
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — технические решения.
- [PROJECT_STATE.md](docs/PROJECT_STATE.md) — актуальное состояние и следующая задача.
- [CHANGELOG.md](docs/CHANGELOG.md) — журнал изменений.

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

## ИИ-ассистент

Скопируй `apps/api/.env.example` в `apps/api/.env` и задай `OPENAI_API_KEY`, доступный ID модели в `OPENAI_MODEL` и секретный случайный код `BUILDLY_ASSISTANT_CODE` длиной от 24 символов. Из корня репозитория запусти:

```sh
node --env-file=apps/api/.env apps/api/assistant.ts
```

Скопируй `apps/client/.env.example` в `apps/client/.env` и перезапусти клиент. Для локальной веб-версии используются порты 8081 и 8787. Если меняешь порт или адрес клиента, укажи его точный origin в `BUILDLY_WEB_ORIGIN`. В интерфейсе введи код доступа к Buildly. Ключ OpenAI читается только на сервере.

Endpoint слушает loopback. Для доступа с отдельного устройства потребуется HTTPS reverse proxy и его публичный URL в `EXPO_PUBLIC_ASSISTANT_URL`. Реальные ответы требуют действующего ключа и настроенной модели.

## Проверки и комплект РИД

Из корня репозитория запусти `node --test apps/client/tests/lessons.test.ts apps/api/assistant.test.ts`. Описание исходных текстов и функций находится в [rid/README.md](rid/README.md).

## Дизайн
Исходные материалы: Buildly.pdf, презентация акселератора и оригинальный макет Figma. Добавить разрешенные к публикации экспортированные экраны и ассеты в design/. Не публиковать персональные данные из презентаций.
