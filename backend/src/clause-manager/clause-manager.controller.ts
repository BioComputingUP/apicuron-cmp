import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  Put,
  InternalServerErrorException,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ClauseModel } from './models/clause.model';
import { assertError } from 'src/util/assert-error';

import { Authenticated } from '../admin-auth/authenticated.decorator';
import { User } from '../admin-auth/current-admin.decorator';

@ApiTags('Clause Management')
@Controller('clauses')
export class ClauseManagerController {
  constructor(private readonly clauseService: ClauseModel) {}

  @Post()
  @Authenticated()
  @ApiOperation({ summary: 'Create a new permission' })
  async createPermission(
    @Body() body: { identifier: string; name: string; description: string },
    @User() admin: { sub: number },
  ) {
    try {
      await this.clauseService.create(
        body.identifier,
        body.identifier,
        body.name,
        body.description,
        admin.sub,
      );
      return { success: true, identifier: body.identifier };
    } catch (error: unknown) {
      assertError(error);

      throw new InternalServerErrorException(
        error?.message || 'Error creating permission',
      );
    }
  }

  @Put(':identifier')
  @Authenticated()
  @ApiOperation({ summary: 'Modify an existing permission' })
  async modifyPermission(
    @Param('identifier') identifier: string,
    @Body() body: { name: string; description: string },
    @User() admin: { sub: number },
  ) {
    try {
      await this.clauseService.modify(
        identifier,
        body.name,
        body.description,
        admin.sub,
      );
      return { success: true, identifier };
    } catch (error: unknown) {
      assertError(error);
      throw new InternalServerErrorException(
        error?.message || 'Error modifying permission',
      );
    }
  }

  @Delete(':identifier')
  @Authenticated()
  @ApiOperation({ summary: 'Delete a permission' })
  async deletePermission(
    @Param('identifier') identifier: string,
    @User() admin: { sub: number },
  ) {
    try {
      await this.clauseService.delete(identifier, admin.sub);
      return { success: true, identifier };
    } catch (error: unknown) {
      assertError(error);
      throw new InternalServerErrorException(
        error?.message || 'Error deleting permission',
      );
    }
  }
}
