import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrcidService } from './orcid.service';
import { type Request, type Response } from 'express';
import { OrcidIdPipe } from '../util/orcid-checksum';
import { ConfigService } from '@nestjs/config';
import { getAllowedOrigins } from '../config/app-config';

@ApiTags('ORCID Management')
@Controller('orcid')
export class OrcidController {
  constructor(
    protected orcid: OrcidService,
    protected config: ConfigService,
  ) {}

  @Get('search')
  @ApiOperation({ summary: 'Search the ORCID registry' })
  async search(@Query('query') query: string, @Res() response: Response) {
    const searchText = `given-and-family-names:${query} OR credit-name:${query}`;
    const orcidResponse = await this.orcid.expandedSearch(searchText);
    response.status(orcidResponse.status).send(orcidResponse.data);
  }

  @Get('oauth/config')
  @ApiOperation({ summary: 'Get public ORCID OAuth configuration' })
  getOauthConfig(@Req() request: Request) {
    const origin = `${request.protocol}://${request.get('host')}`;
    return this.orcid.getPublicOauthConfig(origin);
  }

  @Get('oauth/callback')
  @ApiOperation({ summary: 'OAuth popup callback landing page' })
  oauthCallback(@Res() response: Response) {
    // The authorization code is only posted to origins allowed by CORS_ORIGINS.
    // postMessage silently drops messages whose targetOrigin doesn't match the
    // opener, so posting to every allowed origin is safe.
    const allowed = getAllowedOrigins(this.config);
    const targets = JSON.stringify(allowed === '*' ? ['*'] : allowed);
    response.type('html').send(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>ORCID Authentication</title>
</head>
<body>
  <p>Authenticating with ORCID... Please wait.</p>
  <script>
    (function() {
      try {
        var params = new URLSearchParams(window.location.search);
        var code = params.get('code');
        var error = params.get('error');
        var state = params.get('state');
        if (window.opener) {
          var targets = ${targets};
          for (var i = 0; i < targets.length; i++) {
            window.opener.postMessage({ type: 'ORCID_AUTH_CODE', code: code, error: error, state: state }, targets[i]);
          }
          window.close();
        } else {
          document.body.innerHTML = code
            ? '<p>Authentication complete. You may return to the application.</p>'
            : '<p>Authentication failed: ' + (error || 'Unknown error') + '</p>';
        }
      } catch (e) {
        console.error('Error during postMessage:', e);
      }
    })();
  </script>
</body>
</html>`);
  }

  @Post('oauth/exchange')
  @ApiOperation({
    summary: 'Exchange ORCID authorization code for local JWT token',
  })
  async exchangeCode(@Body() body: { code: string; redirectUri?: string }) {
    const result = await this.orcid.exchangeCode(body.code, body.redirectUri);
    const localToken = await this.orcid.generateLocalToken(
      result.orcid,
      result.name,
    );
    return {
      access_token: localToken,
      orcid: result.orcid,
      name: result.name,
    };
  }

  @Get('verify/:orcidId')
  @ApiOperation({ summary: 'Verify an ORCID ID against the ORCID registry' })
  async verifyOrcidId(@Param('orcidId', OrcidIdPipe) orcidId: string) {
    const valid = await this.orcid.verifyOrcidId(orcidId);
    return { valid };
  }
}
