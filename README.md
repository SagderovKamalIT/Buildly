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
Клиент находится в `apps/client`. Требуется Node.js 22.13+ и npm.

```sh
cd apps/client
npm ci
npm run web
```

- `npm start` запускает Metro для подключения устройства через совместимый клиент Expo.
- `npm run android` открывает приложение на подключённом Android-устройстве или эмуляторе.
- `npm run ios` открывает приложение в iOS Simulator на macOS.
- `npm run lint`, `npm run typecheck` и `npm run build:web` проверяют клиент и собирают статический сайт в `dist/`.

## Дизайн
Исходные материалы: Buildly.pdf, презентация акселератора и оригинальный макет Figma. Добавить разрешенные к публикации экспортированные экраны и ассеты в design/. Не публиковать персональные данные из презентаций.
