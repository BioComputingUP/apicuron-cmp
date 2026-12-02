# syntax=docker/dockerfile:1
#
# The CMP server: the NestJS API with the dashboard (served at /) and the
# consent widget (served at /widget/widget.js) in one image.
#
# Build context: server/. The widget comes from the `consent-lib` named build
# context, which is the `wc` target of consent-lib/Dockerfile (Node 16), so
# this image never needs Node 16 itself. docker-bake.hcl at the repository
# root wires the two together:
#
#   docker buildx bake -f docker-bake.hcl server   # or: npm run server:build

# ---------------------------------------------------------------- development
# Used by docker-compose.yml for both the api and dashboard services; the
# source folders are bind-mounted and dependencies installed on first start.
FROM node:24-bookworm AS dev
ARG UID=1000
ARG GID=1000
RUN groupmod -g $GID node && usermod -u $UID -g $GID node
USER node
WORKDIR /home/node/app

# ------------------------------------------------------------ dashboard build
FROM node:24-bookworm-slim AS dashboard-build
WORKDIR /app
COPY dashboard/package.json dashboard/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY dashboard/ ./
RUN npx ng build --configuration production

# ------------------------------------------------------------------ API build
FROM node:24-bookworm AS api-build
WORKDIR /app
COPY api/package.json api/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY api/ ./
RUN npm run build && npm prune --omit=dev

# ----------------------------------------------------------------- production
FROM node:24-bookworm-slim AS prod
ENV NODE_ENV=production \
    PORT=3000 \
    DB_FILE_PATH=data/data.sqlite \
    DASHBOARD_DIR=/app/dashboard \
    WIDGET_DIR=/app/widget
WORKDIR /app
COPY --from=api-build --chown=node:node /app/package.json ./
COPY --from=api-build --chown=node:node /app/node_modules ./node_modules
COPY --from=api-build --chown=node:node /app/dist ./dist
COPY --from=api-build --chown=node:node /app/drizzle ./drizzle
COPY --from=dashboard-build /app/dist/dashboard/browser ./dashboard
COPY --from=consent-lib / ./widget
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
VOLUME ["/app/data"]
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/api/version').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/src/main"]
