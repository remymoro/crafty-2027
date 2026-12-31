# Deux images : l'API (cible api) et le site (cible web).
FROM node:24-trixie-slim AS build
WORKDIR /app
# Prisma a besoin d'OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY . .
RUN npm ci

FROM build AS build-web
RUN npm run build --workspace @crafty/web

FROM build AS build-api
RUN npm prune --omit=dev --ignore-scripts && rm -rf apps/web apps/web-e2e

FROM node:24-trixie-slim AS api
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 CHECKPOINT_DISABLE=1 HOME=/tmp
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build-api /app .
USER 10001:10001
EXPOSE 3000
# La même façon de lancer l'API qu'en développement : tsx lit le TypeScript.
CMD ["node", "--import", "tsx", "apps/api/src/main.ts"]

FROM nginxinc/nginx-unprivileged:1.30-alpine AS web
COPY infra/web/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build-web /app/apps/web/dist/browser /usr/share/nginx/html
EXPOSE 8080
