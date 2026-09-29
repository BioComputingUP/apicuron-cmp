import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  ForbiddenException,
  Get,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Param,
  Post,
  Req,
  SerializeOptions,
  UseInterceptors,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { Request } from 'express';
import { type DBClient, InjectDBClient } from 'src/database/';
import { ConsentStatus, format } from 'src/database/types';
import { assertError } from 'src/util/assert-error';
import { JwtPayload } from '../auth/auth.types';
import { ClauseModel } from '../clause-manager/models/clause.model';
import { OrcidAuthenticated } from '../orcid/orcid-authenticated.decorator';
import { OrcidService } from '../orcid/orcid.service';
import {
  GetAllConsentsOperation,
  GetUserClauseDecisionOperation,
  GetUsersByClauseOperation,
} from './consent-manager.decorators';
import { OrcidGrantConsentDto } from './dto/grant-consent.dto';
import {
  ClauseDecisionDto,
  ClauseIdDto,
  ClauseUserIdDto,
  UserClauseDecisionsDto,
  UserDecidedOnClauseDto,
  UserIdentifierDto,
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

  @ApiOperation({
    summary: 'Grant consent for a user and a specific clause',
    description:
      'Grants consent for a user and a specific clause by appending a ConsentGranted event to the consent stream.',
    // tags: ['Consent Management'],
  })
  @Post('grant')
  @OrcidAuthenticated()
  async grantConsent(
    @Body() grantConsent: OrcidGrantConsentDto,
    @Req() req: Request & { user: JwtPayload },
  ) {
    const authenticatedOrcid = req.user.sub;
    if (authenticatedOrcid !== grantConsent.orcidId) {
      throw new ForbiddenException(
        'You cannot grant consent for another ORCID user',
      );
    }

    const verified = await this.orcidService.verifyOrcidId(
      grantConsent.orcidId,
    );
    if (!verified) {
      throw new BadRequestException(
        `ORCID ID ${grantConsent.orcidId} is invalid or does not exist on the registry`,
      );
    }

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
  @OrcidAuthenticated()
  async revokeConsent(
    @Body() body: { orcidId: string; clauseIdentifier: string },
    @Req() req: Request & { user: JwtPayload },
  ) {
    const authenticatedOrcid = req.user.sub;
    if (authenticatedOrcid !== body.orcidId) {
      throw new ForbiddenException(
        'You cannot revoke consent for another ORCID user',
      );
    }

    const verified = await this.orcidService.verifyOrcidId(body.orcidId);
    if (!verified) {
      throw new BadRequestException(
        `ORCID ID ${body.orcidId} is invalid or does not exist on the registry`,
      );
    }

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
          (decision): ClauseDecisionDto => ({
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
        where: {
          clause_id,
        },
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

  @UseInterceptors(ClassSerializerInterceptor)
  @SerializeOptions({ excludeExtraneousValues: true, type: UserDecidedOnClauseDto })
  @Get(':clause_id/:orcid')
  @GetUserClauseDecisionOperation()
  async getUserClauseDecisionStatus(
    @Param() userDto: ClauseUserIdDto,
  ): Promise<UserDecidedOnClauseDto> {
    const { orcid, clause_id } = userDto;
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
      `Found Decision for ${clause_id}/${orcid} status=${format(decision.status)} timestamp=${decision.timestamp}`,
    );
    const hasClause = decision.status;
    // const userHasClause = plainToInstance<
    //   UserDecidedOnClauseDto,
    //   UserDecidedOnClauseDto
    // >(
    //   UserDecidedOnClauseDto,
    //   ,
    //   {
    //     excludeExtraneousValues: true,

    //   },
    // );
    // console.log({ userHasClause });
    return {
      user: {
        orcid: decision.user_orcidId,
      },
      clause: decision.clause,
      status: hasClause,
    };
  }
}
