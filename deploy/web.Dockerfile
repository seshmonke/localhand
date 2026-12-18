# syntax=docker/dockerfile:1
FROM node:26-bookworm-slim AS build

RUN apt-get update \
 && apt-get install -y --no-install-recommends git \
 && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.23.0
WORKDIR /src

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/i18n/package.json packages/i18n/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN git init -q
RUN pnpm install --frozen-lockfile

COPY packages packages
COPY apps/web apps/web

RUN pnpm --filter @localhand/shared build \
 && pnpm --filter @localhand/i18n build \
 && pnpm --filter @localhand/web build

FROM nginx:stable-alpine AS runtime

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/apps/web/dist /usr/share/nginx/html

EXPOSE 8080
