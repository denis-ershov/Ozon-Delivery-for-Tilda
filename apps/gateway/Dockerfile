# Multi-stage Dockerfile для apps/gateway
FROM node:20-alpine AS builder

WORKDIR /app

# Установка pnpm
RUN npm install -g pnpm

# Копирование исходников монорепо
COPY pnpm-lock.yaml* pnpm-workspace.yaml package.json turbo.json tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/gateway/ ./apps/gateway/

# Установка зависимостей и сборка
RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @ozon-tilda/core build
RUN pnpm --filter @ozon-tilda/sdk build
RUN pnpm --filter @ozon-tilda/provider-ozon build
RUN pnpm --filter @ozon-tilda/gateway build

# Production образ
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV GATEWAY_PORT=3001
ENV HOST=0.0.0.0

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/ ./packages/
COPY --from=builder /app/apps/gateway/dist ./apps/gateway/dist
COPY --from=builder /app/apps/gateway/package.json ./apps/gateway/package.json

EXPOSE 3001

CMD ["node", "apps/gateway/dist/index.js"]
