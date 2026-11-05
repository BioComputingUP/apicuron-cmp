import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../auth/auth.types';
import { isValidOrcid } from '../util/orcid-checksum';
import { orcidUrls, SandboxUrls } from './constants';
import { isOrcidSandbox } from '../config/app-config';

interface OrcidTokenResponse {
  access_token: string;
  orcid: string;
  name?: string;
}

@Injectable()
export class OrcidService {
  orcidUrl: URL;

  logger = new Logger(OrcidService.name);
  isSandbox: boolean;

  constructor(
    protected httpService: HttpService,
    protected config: ConfigService,
    private readonly authService: AuthService,
  ) {
    this.isSandbox = isOrcidSandbox(this.config, () =>
      this.logger.warn(
        'Sandbox mode inferred from ORCID_API_URL. This is deprecated: set ORCID_SANDBOX=true explicitly.',
      ),
    );
    // ORCID_API_URL is an optional advanced override (e.g. a proxy/mirror).
    const orcidApiUrl =
      this.config.get<string>('ORCID_API_URL') ||
      (this.isSandbox ? SandboxUrls.publicApi : orcidUrls.publicApi);
    this.orcidUrl = new URL(orcidApiUrl);
    if (this.isSandbox) {
      this.logger.warn(
        'ORCID sandbox mode is enabled. Never use it in production.',
      );
    }
    this.logger.debug(`Using ORCID API URL: ${this.orcidUrl.href}`);
  }

  async expandedSearch(solrQuery: string) {
    const response = await this.httpService.axiosRef.get(
      `${this.orcidUrl.href}expanded-search`,
      {
        params: {
          q: solrQuery,
          rows: 20,
        },
        headers: {
          Accept: 'application/orcid+json',
        },
        validateStatus: () => true,
      },
    );

    return response;
  }

  async exchangeCode(
    code: string,
    redirectUri?: string,
  ): Promise<{ access_token: string; orcid: string; name: string }> {
    const clientId = this.config.get<string>('ORCID_CLIENT_ID');
    const clientSecret = this.config.get<string>('ORCID_CLIENT_SECRET');
    const configuredRedirectUri = this.config.get<string>('ORCID_REDIRECT_URI');

    if (!clientId || !clientSecret) {
      throw new Error('ORCID OAuth credentials are not configured');
    }

    const tokenUrl = this.isSandbox
      ? SandboxUrls.oauthToken
      : orcidUrls.oauthToken;

    const params = new URLSearchParams();
    params.append('client_id', clientId);
    params.append('client_secret', clientSecret);
    params.append('grant_type', 'authorization_code');
    params.append('code', code);

    const finalRedirectUri = redirectUri || configuredRedirectUri;
    if (finalRedirectUri) {
      params.append('redirect_uri', finalRedirectUri);
    }

    try {
      const response = await this.httpService.axiosRef.post(
        tokenUrl,
        params.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
          },
        },
      );

      const data = response.data as OrcidTokenResponse;
      if (!data || !data.orcid) {
        throw new Error('Invalid response from ORCID OAuth token exchange');
      }

      return {
        access_token: data.access_token,
        orcid: data.orcid,
        name: data.name || '',
      };
    } catch (error: unknown) {
      const err = error as Error & { response?: { data?: unknown } };
      const errorMsg = err.response?.data
        ? JSON.stringify(err.response.data)
        : err.message;
      this.logger.error(`ORCID OAuth token exchange failed: ${errorMsg}`);
      throw new UnauthorizedException(
        `Failed to authenticate with ORCID: ${errorMsg}`,
      );
    }
  }

  async generateLocalToken(orcid: string, name: string): Promise<string> {
    return this.authService.generateToken({
      sub: orcid,
      role: UserRole.OrcidUser,
      name,
    });
  }

  async verifyOrcidId(orcidId: string): Promise<boolean> {
    if (!isValidOrcid(orcidId)) {
      return false;
    }
    try {
      const baseRegistryUrl = this.isSandbox
        ? SandboxUrls.baseRegistry
        : orcidUrls.baseRegistry;

      const response = await this.httpService.axiosRef.get(
        `${baseRegistryUrl}${orcidId}`,
        {
          headers: {
            Accept: 'application/json',
          },
          validateStatus: (status) => status === 200,
        },
      );
      return !!response.data;
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(
        `Error verifying ORCID ID ${orcidId} on ORCID: ${err.message}`,
      );
      return false;
    }
  }

  getPublicOauthConfig(originOrBaseUrl?: string): {
    clientId: string;
    isSandbox: boolean;
    authorizeUrl: string;
    callbackUrl: string;
  } {
    const clientId = this.config.get<string>('ORCID_CLIENT_ID') || '';
    const authorizeUrl = this.isSandbox
      ? SandboxUrls.oauthAuthorize
      : orcidUrls.oauthAuthorize;

    let callbackUrl = this.config.get<string>('ORCID_REDIRECT_URI') || '';
    if (!callbackUrl && originOrBaseUrl) {
      const trimmed = originOrBaseUrl.endsWith('/')
        ? originOrBaseUrl.slice(0, -1)
        : originOrBaseUrl;
      callbackUrl = `${trimmed}/orcid/oauth/callback`;
    }

    return {
      clientId,
      isSandbox: this.isSandbox,
      authorizeUrl,
      callbackUrl,
    };
  }
}
