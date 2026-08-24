import { UseGuards, applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuthGuard } from '../auth.guard';
import { Roles } from '../roles.decorator';
import { UserRole } from '../auth.types';

export function Authenticated() {
  return applyDecorators(
    Roles(UserRole.Admin),
    UseGuards(AuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
  );
}
