// `ng serve` forwards API and widget requests to the CMP API, so development
// uses the same same-origin URLs as production. In Docker Compose the API is
// reachable as http://api:3000 (set API_PROXY_TARGET).
const target = process.env.API_PROXY_TARGET ?? 'http://localhost:3000';

export default {
  '/api': { target, changeOrigin: true },
  '/widget': { target, changeOrigin: true },
};
