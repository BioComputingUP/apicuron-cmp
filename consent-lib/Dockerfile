# syntax=docker/dockerfile:1
#
# Angular 14 needs Node 16, so every consent-lib task runs in this image. CI,
# the release workflow and the server image all build through it.
#
#   docker build --target check .                     # lint + unit tests
#   docker build --target out --output dist/out .     # dist/out/{lib,wc,demo}
#
# `out` holds the Angular library (lib/, npm), the widget.js package (wc/, npm)
# and the demo site (demo/). The server image uses the `wc` target alone.
#
# From the repository root, `npm run lib:check` / `npm run lib:build` wrap these.

# ------------------------------------------------------------------- node
# Node 16 is end-of-life and has no Debian trixie image. Its official binary
# only needs glibc, so it is copied onto a supported Debian release; the OS
# packages (Chromium for the tests) then come from trixie, not from bookworm.
FROM node:16.20.2-bookworm-slim AS node16

FROM debian:trixie-slim AS node
COPY --from=node16 /usr/local/bin/node /usr/local/bin/node
COPY --from=node16 /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

# ------------------------------------------------------------------- deps
FROM node AS deps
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
RUN npm run lint:check && npm run test:ci

# ------------------------------------------------------------------ build
FROM deps AS build
# Recorded in widget manifest.json (the server image passes the commit).
ARG GIT_SHA=unknown
ENV GIT_SHA=$GIT_SHA
RUN npm run build

# ---------------------------------------------------------------- outputs
FROM scratch AS wc
COPY --from=build /app/packages/apicuron-consent-wc/ /

FROM scratch AS out
COPY --from=build /app/dist/apicuron-consent/ /lib/
COPY --from=build /app/packages/apicuron-consent-wc/ /wc/
COPY --from=build /app/dist/consent-widget/ /demo/
