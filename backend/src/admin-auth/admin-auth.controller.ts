import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AdminAuthService } from './admin-auth.service';
import { LoginDto, SetupDto } from './dto/admin-auth.dto';

@ApiTags('Admin Auth')
@Controller('admin-auth')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

  @Post('setup')
  @ApiOperation({
    summary: 'Setup the initial admin account (works only once)',
  })
  async setup(@Body() body: SetupDto) {
    return this.authService.setup(body.username, body.password);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login to receive an admin JWT' })
  async login(@Body() body: LoginDto) {
    return this.authService.login(body.username, body.password);
  }
}
