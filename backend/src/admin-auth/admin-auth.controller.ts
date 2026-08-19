import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { AdminAuthService } from './admin-auth.service';
import { LoginDto, SetupDto, SetupResponseDto, LoginResponseDto } from './dto/admin-auth.dto';

@ApiTags('Admin Auth')
@Controller('admin-auth')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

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
}
