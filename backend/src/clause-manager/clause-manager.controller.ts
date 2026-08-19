import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  Put,
  Get,
  Query,
  InternalServerErrorException,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ClauseModel } from './models/clause.model';
import { assertError } from '../util/assert-error';
import { InjectDBClient, type DBClient } from '../database';
import { clauses } from '../database/schema/schema';
import { ClauseResponseDto, GetClausesQueryDto } from './dtos/clause.dto';
import { eq } from 'drizzle-orm';

import { Authenticated } from '../admin-auth/authenticated.decorator';
import { User } from '../admin-auth/current-admin.decorator';

@ApiTags('Clause Management')
@Controller('clauses')
export class ClauseManagerController {
  constructor(
    private readonly clauseService: ClauseModel,
    @InjectDBClient() private readonly dbClient: DBClient,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all clauses' })
  async getClauses(
    @Query() queryDto: GetClausesQueryDto,
  ): Promise<ClauseResponseDto[]> {
    try {
      let query = this.dbClient.select().from(clauses);
      
      if (!queryDto.includeDeleted) {
        query = query.where(eq(clauses.is_deleted, false)) as any;
      }
        
      const allClauses = await query;
        
      return allClauses.map((clause) => ({
        identifier: clause.identifier,
        name: clause.name,
        description: clause.description,
        isDeleted: clause.is_deleted,
      }));
    } catch (error: unknown) {
      assertError(error);
      throw new InternalServerErrorException(
        error?.message || 'Error fetching clauses',
      );
    }
  }

  @Post()
  @Authenticated()
  @ApiOperation({ summary: 'Create a new clause' })
  async createClause(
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
  @ApiOperation({ summary: 'Modify an existing clause' })
  async modifyClause(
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
