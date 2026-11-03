/**
 * Development defaults. In deployed containers the API URL is provided at
 * runtime through /config.json (written by the nginx entrypoint from $API_URL),
 * see AppConfigService.
 */
export const environment = {
  apiUrl: 'http://localhost:3000',
  /** ms to wait for the read model to catch up after a write */
  safetyDelay: 300,
};
