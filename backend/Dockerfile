# syntax=docker/dockerfile:1

# ---------------------------------------------------------------- development
# Source is bind-mounted by docker-compose.yml; dependencies are installed on
# first start if missing.
FROM node:jod-bookworm AS dev
WORKDIR /home/node/app
ARG UID=1000
ARG GID=1000
RUN groupmod -g $GID node && usermod -u $UID -g $GID node
USER node
CMD ["sh", "-c", "[ -d node_modules ] || npm ci; npm run start:dev"]

# ---------------------------------------------------------------------- build
FROM node:jod-bookworm AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# ----------------------------------------------------------------- production
FROM node:jod-bookworm-slim AS prod
ENV NODE_ENV=production \
    PORT=3000 \
    DB_FILE_PATH=data/data.sqlite
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/drizzle ./drizzle
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
VOLUME ["/app/data"]
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/admin-auth/needs-setup').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/src/main"]
