import { Body, Controller, Post, Get } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { AdminAuthService } from './admin-auth.service';
import {
  LoginDto,
  SetupDto,
  SetupResponseDto,
  LoginResponseDto,
  NeedsSetupResponseDto,
} from './dto/admin-auth.dto';
import { Authenticated } from '../auth/decorators/authenticated.decorator';

@ApiTags('Admin Auth')
@Controller('admin-auth')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

  @Get('needs-setup')
  @ApiOperation({ summary: 'Check if initial admin setup is required' })
  @ApiOkResponse({
    description: 'Returns true if no admin accounts exist yet.',
    type: NeedsSetupResponseDto,
  })
  async needsSetup(): Promise<NeedsSetupResponseDto> {
    return this.authService.needsSetup();
  }

  @Post('setup')
  @ApiOperation({
    summary: 'Setup the initial admin account (works only once)',
  })
  @ApiCreatedResponse({
    description: 'The admin account has been successfully created.',
    type: SetupResponseDto,
  })
  async setup(@Body() body: SetupDto): Promise<SetupResponseDto> {
    return this.authService.setup(body.username, body.password);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login to receive an admin JWT' })
  @ApiOkResponse({
    description: 'Successful login returns a JWT access token.',
    type: LoginResponseDto,
  })
  async login(@Body() body: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(body.username, body.password);
  }

  @Get('validate')
  @Authenticated()
  @ApiOperation({ summary: 'Validate the admin JWT' })
  @ApiOkResponse({ description: 'Token is valid' })
  validate() {
    return { valid: true };
  }
}
