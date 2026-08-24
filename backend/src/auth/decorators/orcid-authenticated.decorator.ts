import { UseGuards, applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuthGuard } from '../auth.guard';
import { Roles } from '../roles.decorator';
import { UserRole } from '../auth.types';

export function OrcidAuthenticated() {
  return applyDecorators(
    Roles(UserRole.OrcidUser),
    UseGuards(AuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
  );
}
