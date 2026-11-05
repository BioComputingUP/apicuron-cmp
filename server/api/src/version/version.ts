import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Version of the HTTP contract (semver), independent of the release version.
 * Bump it only when the API changes: minor for additions, major for breaking
 * changes. The consent library declares the range it supports (API_COMPAT in
 * consent-lib/projects/apicuron-consent/src/lib/version.ts).
 */
export const API_VERSION = '1.0.0';

/** Release version of the server, from package.json (bumped by release-please). */
export function readServerVersion(cwd = process.cwd()): string {
  try {
    const pkg = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')) as { version?: string };
    return pkg.version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}
