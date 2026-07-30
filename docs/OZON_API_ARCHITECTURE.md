# Ozon API Architecture

Официальная документация: [Ozon Seller API — OzonLogistics](https://docs.ozon.ru/api/seller/#tag/OzonLogistics)

## Auth

Заголовки `Client-Id` + `Api-Key` — только в gateway, encrypted в БД.

Base URL: `https://api-seller.ozon.ru`

## Provider abstraction

`DeliveryProvider` в `packages/sdk` → `OzonProviderV1` в `packages/providers/ozon`.

## Endpoints

См. [api-reference/ozon/ozon-logistics.md](./api-reference/ozon/ozon-logistics.md) и [PROJECT_PLAN.md](./PROJECT_PLAN.md#ozon-api-справочно).
