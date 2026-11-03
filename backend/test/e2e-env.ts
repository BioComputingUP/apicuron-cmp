import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Environment for e2e tests. Requires a reachable KurrentDB
 * (default: `docker compose up -d kurrentdb` → localhost:2113).
 */
export function setupE2eEnv() {
  const dir = mkdtempSync(join(tmpdir(), 'cmp-e2e-'));
  process.env.JWT_SECRET ??= 'e2e-secret';
  process.env.DB_FILE_PATH = join(dir, 'e2e.sqlite');
  process.env.KURRENTDB_CONNECTION_STRING ??=
    'kurrentdb://localhost:2113?tls=false';
  process.env.ORCID_SANDBOX ??= 'true';
  process.env.CORS_ORIGINS ??= 'http://localhost:4200';
}
