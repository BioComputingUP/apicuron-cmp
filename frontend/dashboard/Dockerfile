# syntax=docker/dockerfile:1

# ---------------------------------------------------------------- development
FROM node:24-bookworm-slim AS dev
WORKDIR /home/node/app
ARG UID=1000
ARG GID=1000
RUN groupmod -g $GID node && usermod -u $UID -g $GID node
USER node
CMD ["sh", "-c", "[ -d node_modules ] || npm ci; npm start"]

# ---------------------------------------------------------------------- build
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build --configuration production

# ----------------------------------------------------------------- production
# Static files on nginx. /config.json is generated at start-up from $API_URL,
# so the same image works for every deployment.
FROM nginx:1.27-alpine AS prod
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-write-config.sh /docker-entrypoint.d/40-write-config.sh
RUN chmod +x /docker-entrypoint.d/40-write-config.sh
COPY --from=build /app/dist/dashboard/browser /usr/share/nginx/html
EXPOSE 80
