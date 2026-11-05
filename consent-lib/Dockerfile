# syntax=docker/dockerfile:1
#
# Angular 14 needs Node 16, so every consent-lib task runs in this image. CI,
# the release workflow and the server image all build through it.
#
#   docker build --target check .                          # lint + unit tests
#   docker build --target lib  --output dist/out/lib  .    # Angular library (npm)
#   docker build --target wc   --output dist/out/wc   .    # widget.js package (npm, server)
#   docker build --target demo --output dist/out/demo .    # demo site
#
# From the repository root, `npm run lib:check` / `npm run lib:build` wrap these.

# ------------------------------------------------------------------- deps
FROM node:16-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

# ------------------------------------------------------------ lint + tests
FROM deps AS check
RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium \
 && rm -rf /var/lib/apt/lists/*
ENV CHROME_BIN=/usr/bin/chromium
RUN npm run lint:check && npm run test:lib:ci

# ------------------------------------------------------------------ build
FROM deps AS build
# Recorded in widget manifest.json (the server image passes the commit).
ARG GIT_SHA=unknown
ENV GIT_SHA=$GIT_SHA
RUN npm run build:wc \
 && npx ng build consent-widget --configuration production

# ---------------------------------------------------------------- outputs
FROM scratch AS lib
COPY --from=build /app/dist/apicuron-consent/ /

FROM scratch AS wc
COPY --from=build /app/packages/apicuron-consent-wc/ /

FROM scratch AS demo
COPY --from=build /app/dist/consent-widget/ /
