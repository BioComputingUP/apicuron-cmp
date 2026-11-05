import { ConfigService } from '@nestjs/config';

/**
 * SQLite file, relative to the backend working directory. Kept in its own
 * folder because WAL mode adds `-wal` and `-shm` files next to it, and the
 * three files must stay together (one Docker volume in production).
 */
export const DEFAULT_DB_FILE_PATH = 'data/data.sqlite';

/**
 * Every API route lives under `/api`; the dashboard is served at `/` and the
 * widget bundle at `/widget/*` (both outside the prefix).
 */
export const API_PREFIX = 'api';

export const DEFAULT_KURRENTDB_CONNECTION_STRING =
  'kurrentdb://kurrentdb:2113?tls=false&gossipTimeout=10&defaultDeadline=10000&keepAliveInterval=15000&keepAliveTimeout=15000';

/** Parses a boolean-ish env value ("true", "1", "yes"). */
export function parseBool(value: unknown, fallback = false): boolean {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string' && typeof value !== 'number') return fallback;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
}

/**
 * Allowed browser origins (CORS + OAuth popup postMessage targets).
 * `CORS_ORIGINS` is a comma-separated list; empty/unset or "*" allows any origin
 * (development only).
 */
export function getAllowedOrigins(config: ConfigService): string[] | '*' {
  const raw = config.get<string>('CORS_ORIGINS')?.trim();
  if (!raw || raw === '*') return '*';
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/**
 * ORCID sandbox mode is selected by `ORCID_SANDBOX`. For backwards
 * compatibility, when the flag is unset it is inferred from a sandbox
 * `ORCID_API_URL` (deprecated: set ORCID_SANDBOX explicitly).
 */
export function isOrcidSandbox(config: ConfigService, onDeprecatedInference?: () => void): boolean {
  const flag = config.get<string>('ORCID_SANDBOX');
  if (flag !== undefined && flag !== null && flag !== '') {
    return parseBool(flag, false);
  }
  const apiUrl = config.get<string>('ORCID_API_URL');
  if (apiUrl && apiUrl.includes('sandbox')) {
    onDeprecatedInference?.();
    return true;
  }
  return false;
}

/** Background workers (subscriptions, webhook dispatcher) are disabled in CLI runs. */
export function backgroundJobsEnabled(): boolean {
  return (
    process.env.KURRENT_ENABLE_SUBSCRIPTIONS !== 'false' &&
    process.env.ENABLE_SUBSCRIPTIONS !== 'false'
  );
}
