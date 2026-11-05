import { ConfigService } from '@nestjs/config';
import { getAllowedOrigins, isOrcidSandbox, parseBool } from './app-config';

const config = (values: Record<string, string | undefined>) =>
  ({ get: (key: string) => values[key] }) as unknown as ConfigService;

describe('app-config', () => {
  it('parses booleans', () => {
    expect(parseBool('true')).toBe(true);
    expect(parseBool('1')).toBe(true);
    expect(parseBool('false')).toBe(false);
    expect(parseBool(undefined, true)).toBe(true);
  });

  it('parses CORS_ORIGINS', () => {
    expect(getAllowedOrigins(config({}))).toBe('*');
    expect(
      getAllowedOrigins(
        config({ CORS_ORIGINS: 'https://a.org/, https://b.org' }),
      ),
    ).toEqual(['https://a.org', 'https://b.org']);
  });

  it('prefers ORCID_SANDBOX and only infers from ORCID_API_URL when unset', () => {
    const warn = jest.fn();
    expect(isOrcidSandbox(config({ ORCID_SANDBOX: 'true' }))).toBe(true);
    expect(
      isOrcidSandbox(
        config({
          ORCID_SANDBOX: 'false',
          ORCID_API_URL: 'https://pub.sandbox.orcid.org/v3.0/',
        }),
        warn,
      ),
    ).toBe(false);
    expect(warn).not.toHaveBeenCalled();
    expect(
      isOrcidSandbox(
        config({ ORCID_API_URL: 'https://pub.sandbox.orcid.org/v3.0/' }),
        warn,
      ),
    ).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(isOrcidSandbox(config({}))).toBe(false);
  });
});
