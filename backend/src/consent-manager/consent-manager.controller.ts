import {
  applyDecorators,
  Body,
  Controller,
  Get,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { and, desc, eq } from 'drizzle-orm';
import { type DBClient, InjectDBClient } from 'src/database/';
import { clauses, userConsentDecisions } from 'src/database/schema/schema';
import { wrapApiResponse } from 'src/util';
import { assertError } from 'src/util/assert-error';
import { HttpExceptionBody } from 'src/util/http-exception';
import { ClauseModel } from '../permission-manager/models/permission.model';
import { OrcidGrantConsentDto } from './dto/grant-consent.dto';
import {
  ClauseIdDto,
  ClauseUserIdDto,
  UserDecidedOnClauseDto,
  UserIdentifierDto,
  UserClauseDecisionsDto,
  ClauseDecisionDto,
} from './dto/user-clause.dto';
import { ConsentStatus } from 'src/database/types';
import {
  GetAllConsentsOperation,
  GetUsersByClauseOperation,
  GetUserClauseDecisionOperation,
} from './consent-manager.decorators';

@Controller('consent')
@ApiTags('Consent Management')
export class ConsentManagerController {
  logger = new Logger(ConsentManagerController.name);
  constructor(
    protected clauseModel: ClauseModel,
    @InjectDBClient() protected dbClient: DBClient,
  ) {}

  @ApiOperation({
    summary: 'Grant consent for a user and a specific clause',
    description:
      'Grants consent for a user and a specific clause by appending a ConsentGranted event to the consent stream.',
    // tags: ['Consent Management'],
  })
  @Post('grant')
  async grantConsent(@Body() grantConsent: OrcidGrantConsentDto) {
    try {
      await this.clauseModel.grantUserConsent(
        grantConsent.clause.identifier,
        grantConsent.orcidId,
        Date.now(),
      );
      this.logger.debug(
        `Consent granted successfully for user: ${grantConsent.orcidId} and clause: ${grantConsent.clause.identifier}`,
      );
      return { success: true };
    } catch (error: unknown) {
      assertError(error);
      if (error instanceof Error) {
        this.logger.error(error?.message, error?.stack, error?.name);
      }
      throw new InternalServerErrorException(
        `An internal Error occured when granting consent`,
      );
    }
  }

  @ApiOperation({
    summary: 'Revoke consent for a user and a specific clause',
    description:
      'Revokes consent for a user and a specific clause by appending a ConsentRevoked event.',
  })
  @Post('revoke')
  async revokeConsent(
    @Body() body: { orcidId: string; clauseIdentifier: string },
  ) {
    try {
      await this.clauseModel.revokeUserConsent(
        body.clauseIdentifier,
        body.orcidId,
        Date.now(),
      );
      this.logger.debug(
        `Consent revoked successfully for user: ${body.orcidId} and clause: ${body.clauseIdentifier}`,
      );
      return { success: true };
    } catch (error: unknown) {
      assertError(error);
      if (error instanceof Error) {
        this.logger.error(error?.message, error?.stack, error?.name);
      }
      throw new InternalServerErrorException(
        `An internal Error occured when revoking consent`,
      );
    }
  }

  @Get('')
  @GetAllConsentsOperation()
  async getAllUsersConsents() {
    const response = { data: [] as UserClauseDecisionsDto[] };
    const data = await this.dbClient.query.users.findMany({
      with: {
        userConsentDecisions: {
          with: {
            clause: true,
          },
        },
      },
    });

    for (const user of data) {
      if (!user.orcid_id) continue;

      console.log(
        `user ${user.orcid_id} has decisions for: ${user.userConsentDecisions.length} clauses`,
      );

      const entry: UserClauseDecisionsDto = {
        user: { orcid: user.orcid_id },
        decisions: user.userConsentDecisions.map(
          (decision: any): ClauseDecisionDto => ({
            clause: decision.clause,
            status: decision.status,
            timestamp: decision.timestamp,
          }),
        ),
      };

      const userPermissionsDto = plainToInstance(UserClauseDecisionsDto, entry);
      response.data.push(userPermissionsDto);
    }
    return response;
  }

  @Get(':clause_id')
  @GetUsersByClauseOperation()
  async getUsersByClause(@Param() clauseDto: ClauseIdDto) {
    const { clause_id } = clauseDto;
    const response = { data: [] as UserIdentifierDto[] };
    const decisionsData =
      await this.dbClient.query.userConsentDecisions.findMany({
        where: eq(userConsentDecisions.clause_id, clause_id) as any,
        with: {
          user: true,
        },
      });

    response.data = decisionsData.map((decision) =>
      plainToInstance(UserIdentifierDto, {
        orcid: decision.user_orcidId,
      }),
    );

    return response;
  }

  @Get(':clause_id/:orcid')
  @GetUserClauseDecisionOperation()
  async getUserClauseDecisionStatus(
    @Param() userDto: ClauseUserIdDto,
  ): Promise<UserDecidedOnClauseDto> {
    const { orcid, clause_id } = userDto;
    const decision = await this.dbClient.query.userConsentDecisions.findFirst({
      where: and(
        eq(userConsentDecisions.user_orcidId, orcid),
        eq(userConsentDecisions.clause_id, clause_id),
      ) as any,
      with: {
        clause: true,
      },
    });

    if (!decision) {
      throw new NotFoundException(
        `Decision for user with ORCID ID ${orcid} and clause ${clause_id} not found`,
      );
    }

    const hasClause = decision.status === ConsentStatus.Granted;
    const userHasClause = plainToInstance(UserDecidedOnClauseDto, {
      user: {
        orcid: decision.user_orcidId,
      },
      clause: (decision as any).clause,
      isGranted: hasClause,
    });
    return userHasClause;
  }
}
