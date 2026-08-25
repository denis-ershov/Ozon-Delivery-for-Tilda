# Архитектура безопасности и модель угроз (Security Architecture)

> **Статус:** Актуально  
> **Версия:** 1.4.0 (Production-Grade Hardened)  
> **Область действия:** Клиентский виджет T123, Серверный шлюз Gateway API, Tilda Webhook, Хранилище секретов.

---

## 1. Архитектурные границы доверия (Trust Boundaries)

```mermaid
flowchart TD
    subgraph Untrusted [Недоверенный контур (Публичный интернет)]
        Browser[Браузер покупателя Tilda]
        Attacker[Потенциальный нарушитель / Сканеры / Ботнет]
    end

    subgraph SemiTrusted [Полудоверенный контур (Интеграторы)]
        TildaCloud[Серверы Tilda Webhook (185.165.123.0/24)]
    end

    subgraph DMZ [Контур шлюза (DMZ / Protected Gateway)]
        WAF[Rate Limiter + Helmet CSP + Domain Locker]
        Gateway[Fastify Application Server]
        Redis[(Redis Cache)]
    end

    subgraph Isolated [Изолированный контур данных (Secure Vault)]
        Postgres[(PostgreSQL: AES-256-GCM Encrypted Credentials)]
        OzonAPI[Ozon Seller API (HTTPS + Client-Id/Api-Key)]
    end

    Browser -- "HTTPS + site_token" --> WAF --> Gateway
    Attacker -. "DDoS / Brute-force / Spoofing" .-> WAF
    TildaCloud -- "HTTPS POST + Webhook Secret" --> Gateway
    Gateway <--> Redis
    Gateway <--> Postgres
    Gateway -- "Шифрованный mTLS/HTTPS" --> OzonAPI
```

---

## 2. Модель угроз (STRIDE Threat Model)

### 2.1. Внедрение через блок T123 (`<script src="...">`)
| Угроза | Описание | Мера нейтрализации в коде |
|---|---|---|
| **Mixed Content** | Попытка загрузки скрипта по HTTP на HTTPS сайте | В продакшене разрешен только HTTPS + заголовок HSTS `max-age=31536000`. |
| **Tampering** | Модификация скрипта на транзите (MITM) | Использование SRI (Subresource Integrity) контрольной суммы `integrity="sha384-..."`. |
| **Site Token Leak** | Кража `site_token` из HTML разметки | `site_token` не дает доступа к секретам Ozon. Внедрен **Domain-Locking** (`Origin`/`Referer` whitelisting). |
| **Price Tampering** | Подмена цены доставки в DOM перед отправкой формы | Серверный пересчет стоимости корзины и условий бесплатной доставки при обработке вебхука. |

---

## 3. Криптографическая защита секретов (Crypto Implementation)

- **Алгоритм:** `AES-256-GCM` (Authenticated Encryption with Associated Data).
- **Случайный вектор инициализации (IV):** 16 байт на каждую запись.
- **Аутентификационный тег (Auth Tag):** 16 байт для обнаружения любых попыток модификации шифротекста в БД.
- **Хранение паролей продавцов:** `SHA-256` с уникальной криптографической солью.

---

## 4. Защита от DoS/DDoS и злоупотреблений

- **Rate Limiting:** Скользящее окно 120 запросов в минуту на IP (`@fastify/rate-limit`).
- **Кеширование гео-точек:** Запросы списка ПВЗ города кешируются в Redis на 24 часа. Повторные запросы не обращаются к Ozon API и отдаются за 2–5 мс.
- **Маскирование PII в логах (152-ФЗ):** Чувствительные поля (`customerPhone`, `customerEmail`, `password`, `ozonApiKey`, `x-site-token`) автоматически маскируются пино-логгером.

---

## 5. Рекомендации для Production Deployment

1. **DNS & SSL:** Запуск Gateway только за Reverse Proxy (Nginx, Caddy или Cloudflare) с включенным SSL сертификатом Let's Encrypt и HTTP/2.
2. **Переменные окружения (.env):**
   - Установить стойкий криптостойкий `JWT_SECRET` (не менее 64 символов).
   - Задать `ENCRYPTION_KEY` ровно 32 байта (256 бит).
   - `NODE_ENV=production`.
3. **Webhook Tilda:** В личном кабинете Tilda указывать URL с секретным токеном:  
   `https://gateway.store.ru/webhook/tilda/SITE_ID?secret=WHSEC_KEY`.
