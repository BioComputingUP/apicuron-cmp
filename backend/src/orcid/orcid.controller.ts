import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrcidService } from './orcid.service';
import { type Response } from 'express';
import { OrcidIdPipe } from '../util/orcid-checksum';

@ApiTags('ORCID Management')
@Controller('orcid')
export class OrcidController {
  constructor(protected orcid: OrcidService) {}

  @Get('search')
  @ApiOperation({ summary: 'Search the ORCID registry' })
  async search(@Query('query') query: string, @Res() response: Response) {
    const searchText = `given-and-family-names:${query} OR credit-name:${query}`;
    const orcidResponse = await this.orcid.expandedSearch(searchText);
    response.status(orcidResponse.status).send(orcidResponse.data);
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
