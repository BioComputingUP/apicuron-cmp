import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  ForbiddenException,
  Get,
  Logger,
  NotFoundException,
  Param,
  Post,
  SerializeOptions,
  UseInterceptors,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { type DBClient, InjectDBClient } from 'src/database/';
import { format } from 'src/database/types';
import { User } from '../admin-auth/current-admin.decorator';
import { type JwtPayload } from '../auth/auth.types';
import { Authenticated } from '../auth/decorators/authenticated.decorator';
import { OrcidAuthenticated } from '../auth/decorators/orcid-authenticated.decorator';
import { toClauseHttpError } from '../clause-manager/clause-errors';
import { ClauseModel } from '../clause-manager/models/clause.model';
import { OrcidService } from '../orcid/orcid.service';
import {
  GetAllConsentsOperation,
  GetUserClauseDecisionOperation,
  GetUsersByClauseOperation,
} from './consent-manager.decorators';
import { ConsentDecisionRequestDto } from './dto/grant-consent.dto';
import {
  ClauseDecisionDto,
  ClauseIdDto,
  ClauseUserIdDto,
  UserClauseDecisionsDto,
  ClauseUserDecisionDto,
  UserDecidedOnClauseDto,
} from './dto/user-clause.dto';

@Controller('consent')
@ApiTags('Consent Management')
export class ConsentManagerController {
  logger = new Logger(ConsentManagerController.name);
  constructor(
    protected clauseModel: ClauseModel,
    @InjectDBClient() protected dbClient: DBClient,
    protected orcidService: OrcidService,
  ) {}

  /**
   * Ensures the signed-in ORCID user acts on their own behalf and that the
   * ORCID iD exists on the registry.
   */
  private async assertSelf(user: JwtPayload, orcidId: string) {
    if (user.sub !== orcidId) {
      throw new ForbiddenException(
        'You can only record decisions for your own ORCID iD',
      );
    }
    const verified = await this.orcidService.verifyOrcidId(orcidId);
    if (!verified) {
      throw new BadRequestException(
        `ORCID ID ${orcidId} is invalid or does not exist on the registry`,
      );
    }
  }

  @ApiOperation({
    summary: 'Grant consent for a user and a specific clause',
    description:
      'Appends a UserGrantedConsent event to the clause stream. Only the signed-in ORCID user can grant consent for themselves.',
  })
  @Post('grant')
  @OrcidAuthenticated()
  async grantConsent(
    @Body() body: ConsentDecisionRequestDto,
    @User() user: JwtPayload,
  ) {
    await this.assertSelf(user, body.orcidId);
    try {
      await this.clauseModel.grantUserConsent(
        body.clauseIdentifier,
        body.orcidId,
        Date.now(),
      );
    } catch (error: unknown) {
      this.logger.error(
        `Failed to grant consent for ${body.orcidId} on ${body.clauseIdentifier}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw toClauseHttpError(
        error,
        'An internal error occurred when granting consent',
      );
    }
    this.logger.debug(
      `Consent granted for ${body.orcidId} on ${body.clauseIdentifier}`,
    );
    return { success: true };
  }

  @ApiOperation({
    summary: 'Revoke consent for a user and a specific clause',
    description:
      'Appends a UserRevokedConsent event to the clause stream. Only the signed-in ORCID user can revoke consent for themselves.',
  })
  @Post('revoke')
  @OrcidAuthenticated()
  async revokeConsent(
    @Body() body: ConsentDecisionRequestDto,
    @User() user: JwtPayload,
  ) {
    await this.assertSelf(user, body.orcidId);
    try {
      await this.clauseModel.revokeUserConsent(
        body.clauseIdentifier,
        body.orcidId,
        Date.now(),
      );
    } catch (error: unknown) {
      this.logger.error(
        `Failed to revoke consent for ${body.orcidId} on ${body.clauseIdentifier}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw toClauseHttpError(
        error,
        'An internal error occurred when revoking consent',
      );
    }
    this.logger.debug(
      `Consent revoked for ${body.orcidId} on ${body.clauseIdentifier}`,
    );
    return { success: true };
  }

  @Get('')
  @Authenticated()
  @GetAllConsentsOperation()
  async getAllUsersConsents() {
    const users = await this.dbClient.query.users.findMany({
      with: {
        userConsentDecisions: {
          with: {
            clause: true,
          },
        },
      },
    });

    const data = users
      .filter((user) => !!user.orcid_id)
      .map((user) =>
        plainToInstance(UserClauseDecisionsDto, {
          user: { orcid: user.orcid_id },
          decisions: user.userConsentDecisions.map(
            (decision): ClauseDecisionDto => ({
              // Only public fields: the read-model row also holds `version`
              // (a BigInt), which JSON cannot serialize.
              clause: {
                identifier: decision.clause.identifier,
                name: decision.clause.name,
                description: decision.clause.description,
              },
              status: decision.status,
              timestamp: decision.timestamp,
            }),
          ),
        } satisfies UserClauseDecisionsDto),
      );

    return { data };
  }

  @Get(':clause_id')
  @Authenticated()
  @GetUsersByClauseOperation()
  async getUsersByClause(@Param() clauseDto: ClauseIdDto) {
    const decisions = await this.dbClient.query.userConsentDecisions.findMany({
      where: {
        clause_id: clauseDto.clause_id,
      },
    });

    return {
      data: decisions.map(
        (decision): ClauseUserDecisionDto => ({
          orcid: decision.user_orcidId,
          status: decision.status,
          timestamp: decision.timestamp,
        }),
      ),
    };
  }

  @UseInterceptors(ClassSerializerInterceptor)
  @SerializeOptions({
    excludeExtraneousValues: true,
    type: UserDecidedOnClauseDto,
  })
  @Get(':clause_id/:orcid')
  @OrcidAuthenticated()
  @GetUserClauseDecisionOperation()
  async getUserClauseDecisionStatus(
    @Param() userDto: ClauseUserIdDto,
    @User() user: JwtPayload,
  ): Promise<UserDecidedOnClauseDto> {
    const { orcid, clause_id } = userDto;
    if (user.sub !== orcid) {
      throw new ForbiddenException(
        'You can only read your own consent decisions',
      );
    }

    const decision = await this.dbClient.query.userConsentDecisions.findFirst({
      where: {
        user_orcidId: orcid,
        clause_id: clause_id,
      },
      with: {
        clause: true,
      },
    });

    if (!decision) {
      throw new NotFoundException(
        `Decision for user with ORCID ID ${orcid} and clause ${clause_id} not found`,
      );
    }

    this.logger.debug(
      `Found decision for ${clause_id}/${orcid} status=${format(decision.status)} timestamp=${decision.timestamp.toISOString()}`,
    );
    return {
      user: { orcid: decision.user_orcidId },
      clause: decision.clause,
      status: decision.status,
    };
  }
}
