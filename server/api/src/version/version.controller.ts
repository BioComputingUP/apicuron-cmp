import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty } from '@nestjs/swagger';
import { API_VERSION, readServerVersion } from './version';

export class VersionDto {
  @ApiProperty({ example: '1.4.0', description: 'Release version of the server' })
  version!: string;

  @ApiProperty({ example: '1.0.0', description: 'Semver version of the HTTP API contract' })
  apiVersion!: string;
}

@Controller('version')
export class VersionController {
  private readonly version = readServerVersion();

  @Get()
  @ApiOperation({ summary: 'Server and API versions (used by the widget compatibility check)' })
  @ApiOkResponse({ type: VersionDto })
  get(): VersionDto {
    return { version: this.version, apiVersion: API_VERSION };
  }
}
