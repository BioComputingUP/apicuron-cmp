import { Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { API_PREFIX } from '../config/app-config';

/** Paths the dashboard must never shadow: the API and the widget bundle. */
const RESERVED = [`/${API_PREFIX}/`, '/widget/'];

const isReserved = (path: string) =>
  RESERVED.some((prefix) => path === prefix.slice(0, -1) || path.startsWith(prefix));

/**
 * Serves the dashboard build (an Angular SPA) at `/`, same-origin with the API.
 *
 * - Hashed build assets are cached for a year; `index.html` is always revalidated.
 * - Unknown non-API GET paths that accept HTML get `index.html` (client-side routing).
 *
 * Returns false (and serves nothing) when `dir` has no `index.html`, e.g. in
 * development, where `ng serve` hosts the dashboard and proxies `/api`.
 */
export function serveDashboard(app: NestExpressApplication, dir: string): boolean {
  const root = resolve(dir);
  const indexHtml = join(root, 'index.html');
  if (!existsSync(indexHtml)) {
    new Logger('Dashboard').warn(`No dashboard build at ${root}; not serving the dashboard.`);
    return false;
  }

  app.useStaticAssets(root, {
    index: false,
    setHeaders: (res: Response, path: string) => {
      res.setHeader(
        'Cache-Control',
        path.endsWith('.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
      );
    },
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || isReserved(req.path)) return next();
    if (!req.accepts('html')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(indexHtml);
  });

  new Logger('Dashboard').log(`Serving the dashboard from ${root}`);
  return true;
}
