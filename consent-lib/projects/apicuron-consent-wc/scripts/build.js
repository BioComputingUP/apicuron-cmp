/**
 * Concatenates the Angular Elements build into a single widget.js and writes it,
 * with a manifest, into the publishable package
 * packages/apicuron-consent-wc/ (same version as the Angular library).
 */
const fs = require('fs-extra');
const concat = require('concat');
const { join } = require('path');

/**
 * Semver range of CMP API versions the widget supports, read from the
 * library's single source of truth (projects/apicuron-consent/src/lib/version.ts).
 */
const versionTs = fs.readFileSync('projects/apicuron-consent/src/lib/version.ts', 'utf8');
const API_COMPAT = /API_COMPAT\s*=\s*'([^']+)'/.exec(versionTs)?.[1];
if (!API_COMPAT) throw new Error('API_COMPAT not found in version.ts');

/** Commit the widget was built from (set by the Docker build), if known. */
const COMMIT = process.env.GIT_SHA || 'unknown';

const distDir = 'dist/apicuron-consent-wc';
const packageDir = 'packages/apicuron-consent-wc';
const libPackage = require('../../apicuron-consent/package.json');

(async function build() {
  // vendor.js only exists in development builds (vendorChunk)
  const files = ['vendor.js', 'runtime.js', 'polyfills.js', 'main.js']
    .map((f) => join(distDir, f))
    .filter((f) => fs.existsSync(f));
  if (!files.some((f) => f.endsWith('main.js'))) {
    throw new Error(`No main.js found in ${distDir}; run ng build first.`);
  }

  await fs.ensureDir(packageDir);
  const widgetPath = join(packageDir, 'widget.js');
  await concat(files, widgetPath);

  const pkgPath = join(packageDir, 'package.json');
  const pkg = await fs.readJson(pkgPath);
  pkg.version = libPackage.version;
  await fs.writeJson(pkgPath, pkg, { spaces: 2 });

  const manifest = { name: pkg.name, version: pkg.version, apiCompat: API_COMPAT, commit: COMMIT };
  await fs.writeJson(join(packageDir, 'manifest.json'), manifest, { spaces: 2 });

  const size = (fs.statSync(widgetPath).size / 1024).toFixed(0);
  console.log(`Wrote ${widgetPath} (${size} kB, v${pkg.version}) from\n\t${files.join(',\n\t')}`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
