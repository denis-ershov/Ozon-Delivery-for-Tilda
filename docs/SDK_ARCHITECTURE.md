# SDK Architecture

Слои: **Core → SDK → Provider → Gateway**.

Детали интерфейса `DeliveryProvider`, event bus и версионирования API — в [PROJECT_PLAN.md](./PROJECT_PLAN.md) (секции Event Bus, Provider Abstraction).

## Пакеты

- `@ozon-tilda/core` — state machine, events, cache, logger
- `@ozon-tilda/sdk` — контракт провайдера
- `@ozon-tilda/provider-ozon` — OzonLogistics v1

## Зависимости

```
widget → ui, adapter-tilda, sdk, core
sdk → core
provider-ozon → sdk
adapter-tilda → core
```
