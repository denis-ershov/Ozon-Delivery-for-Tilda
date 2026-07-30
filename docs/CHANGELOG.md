# Changelog

Все значимые изменения проекта документируются в этом файле.

## [Unreleased]

### Добавлено

- Структура монорепо: `apps/`, `packages/`, `docs/`, `tilda/`
- `docs/PROJECT_PLAN.md` — план проекта (SDK-first архитектура, фазы, оценка трудозатрат)
- Скелеты пакетов: `core`, `sdk`, `providers/ozon`, `adapters/tilda`, `ui`, `widget`
- Скелеты приложений: `gateway`, `dashboard`
- `docker-compose.yml` — PostgreSQL + Redis для разработки
- `pnpm-workspace.yaml`, Turbo, `.env.example`

### Обоснование

Подготовка структуры репозитория перед реализацией Фазы 1 (Core + Gateway).
