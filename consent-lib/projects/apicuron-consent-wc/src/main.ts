import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { CMP_DEFAULT_API_URL } from '../../apicuron-consent/src/public-api';
import { AppModule } from './app.module';

/**
 * The CMP backend serves this bundle at `<backend>/widget/widget.js`, so the
 * origin of the script is the default API URL. Must be read synchronously while
 * the script executes (document.currentScript is null afterwards).
 */
function scriptOrigin(): string | null {
  const script = document.currentScript as HTMLScriptElement | null;
  if (!script?.src) return null;
  try {
    return new URL('/', script.src).href;
  } catch {
    return null;
  }
}

const defaultApiUrl = scriptOrigin();

platformBrowserDynamic([
  { provide: CMP_DEFAULT_API_URL, useValue: defaultApiUrl },
])
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));
