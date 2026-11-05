import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  Put,
  Get,
  Query,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ClauseModel } from './models/clause.model';
import { assertError } from '../util/assert-error';
import { InjectDBClient, type DBClient } from '../database';
import { clauses } from '../database/schema/schema';
import {
  ClauseResponseDto,
  CreateClauseDto,
  GetClausesQueryDto,
  ModifyClauseDto,
} from './dtos/clause.dto';
import { toClauseHttpError } from './clause-errors';
import type { JwtPayload } from '../auth/auth.types';
import { eq } from 'drizzle-orm';

import { Authenticated } from '../auth/decorators/authenticated.decorator';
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
      const allClauses = await this.dbClient
        .select()
        .from(clauses)
        .where(
          queryDto.includeDeleted ? undefined : eq(clauses.is_deleted, false),
        );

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
  async createClause(@Body() body: CreateClauseDto, @User() admin: JwtPayload) {
    try {
      await this.clauseService.create(
        body.identifier,
        body.identifier,
        body.name,
        body.description,
        Number(admin.sub),
      );
      return { success: true, identifier: body.identifier };
    } catch (error: unknown) {
      throw toClauseHttpError(error, 'Error creating clause');
    }
  }

  @Put(':identifier')
  @Authenticated()
  @ApiOperation({ summary: 'Modify an existing clause' })
  async modifyClause(
    @Param('identifier') identifier: string,
    @Body() body: ModifyClauseDto,
    @User() admin: JwtPayload,
  ) {
    if (body.name === undefined && body.description === undefined) {
      throw new BadRequestException('Provide a name and/or a description');
    }
    try {
      await this.clauseService.modify(
        identifier,
        body.name,
        body.description,
        Number(admin.sub),
      );
      return { success: true, identifier };
    } catch (error: unknown) {
      throw toClauseHttpError(error, 'Error modifying clause');
    }
  }

  @Delete(':identifier')
  @Authenticated()
  @ApiOperation({ summary: 'Delete a clause' })
  async deleteClause(
    @Param('identifier') identifier: string,
    @User() admin: JwtPayload,
  ) {
    try {
      await this.clauseService.delete(identifier, Number(admin.sub));
      return { success: true, identifier };
    } catch (error: unknown) {
      throw toClauseHttpError(error, 'Error deleting clause');
    }
  }
}
