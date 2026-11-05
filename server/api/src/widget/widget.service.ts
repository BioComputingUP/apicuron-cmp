import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const WIDGET_PACKAGE = '@biocomputingup/apicuron-consent-wc';
export const WIDGET_FILE = 'widget.js';

export type WidgetManifest = {
  name: string;
  version: string;
  apiCompat?: string;
  /** Commit the widget was built from. */
  commit?: string;
};

/**
 * Locates the prebuilt consent widget bundle.
 *
 * Resolution order:
 *  1. `WIDGET_DIR` (absolute or relative to the working directory). The server
 *     image copies the widget built from consent-lib there; in development it
 *     points at consent-lib/packages/apicuron-consent-wc.
 *  2. An installed `@biocomputingup/apicuron-consent-wc` package (optional).
 */
@Injectable()
export class WidgetService implements OnModuleInit {
  private readonly logger = new Logger(WidgetService.name);
  private dir: string | null = null;
  private manifest: WidgetManifest | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    this.dir = this.resolveDir();
    if (!this.dir) {
      this.logger.warn(
        `Consent widget not found: install ${WIDGET_PACKAGE} or set WIDGET_DIR. /widget/${WIDGET_FILE} will return 404.`,
      );
      return;
    }
    this.manifest = this.readManifest(this.dir);
    this.logger.log(
      `Serving consent widget ${this.manifest?.version ?? '(unknown version)'} from ${this.dir}`,
    );
  }

  get scriptPath(): string | null {
    return this.dir ? join(this.dir, WIDGET_FILE) : null;
  }

  getManifest(): WidgetManifest | null {
    return this.manifest;
  }

  private resolveDir(): string | null {
    const configured = this.config.get<string>('WIDGET_DIR');
    const candidates: string[] = [];
    if (configured) candidates.push(resolve(configured));
    try {
      candidates.push(dirname(require.resolve(`${WIDGET_PACKAGE}/package.json`)));
    } catch {
      // package not installed
    }
    return candidates.find((dir) => existsSync(join(dir, WIDGET_FILE))) ?? null;
  }

  private readManifest(dir: string): WidgetManifest | null {
    for (const file of ['manifest.json', 'package.json']) {
      const path = join(dir, file);
      if (!existsSync(path)) continue;
      try {
        const json = JSON.parse(readFileSync(path, 'utf8')) as Partial<WidgetManifest>;
        if (json.version) {
          return {
            name: json.name ?? WIDGET_PACKAGE,
            version: json.version,
            apiCompat: json.apiCompat,
            commit: json.commit,
          };
        }
      } catch {
        // ignore malformed file
      }
    }
    return null;
  }
}
