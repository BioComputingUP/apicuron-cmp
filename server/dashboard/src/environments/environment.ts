/**
 * The dashboard is served by the CMP server at `/`, so the API is same-origin
 * at `/api`. In development `ng serve` proxies `/api` to the API (proxy.conf.mjs).
 */
export const environment = {
  apiUrl: '/api',
  /** ms to wait for the read model to catch up after a write */
  safetyDelay: 300,
};
