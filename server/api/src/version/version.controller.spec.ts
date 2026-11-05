import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { API_VERSION, readServerVersion } from './version';
import { VersionController } from './version.controller';

describe('VersionController', () => {
  it('returns the server and API versions', () => {
    const res = new VersionController().get();
    expect(res.apiVersion).toBe(API_VERSION);
    expect(res.version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('API_VERSION is a plain semver version', () => {
    expect(API_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('reads the version from package.json, or reports unknown', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cmp-version-'));
    expect(readServerVersion(dir)).toBe('unknown');
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '2.3.4' }));
    expect(readServerVersion(dir)).toBe('2.3.4');
  });
});
