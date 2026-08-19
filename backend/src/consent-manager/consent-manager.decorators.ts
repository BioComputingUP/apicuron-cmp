import { applyDecorators, NotFoundException } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  getSchemaPath,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { wrapApiResponse } from 'src/util';
import { HttpExceptionBody } from 'src/util/http-exception';
import {
  UserClauseDecisionsDto,
  UserIdentifierDto,
  UserDecidedOnClauseDto,
} from './dto/user-clause.dto';

export const GetAllConsentsOperation = () =>
  applyDecorators(
    ApiExtraModels(UserClauseDecisionsDto),
    ApiOperation({
      summary: 'Get clauses decision status for all users recorded',
      description:
        'Retrieves a list of all users and the clauses they have made a decision on.',
      responses: {
        '200': {
          description: 'List of users and their clause decisions.',
          content: {
            'application/json': {
              schema: wrapApiResponse(UserClauseDecisionsDto),
            },
          },
        },
      },
    }),
  );

export const GetUsersByClauseOperation = () =>
  applyDecorators(
    ApiExtraModels(UserIdentifierDto),
    ApiResponse({
      status: 200,
      description: 'List of users that have consented to a specific clause.',
      schema: wrapApiResponse(UserIdentifierDto),
    }),
  );

export const GetUserClauseDecisionOperation = () =>
  applyDecorators(
    ApiExtraModels(UserDecidedOnClauseDto, HttpExceptionBody),
    ApiOperation({
      summary: 'Check if a user has consented to a specific clause',
      description:
        'Retrieves whether a user has consented to a specific clause based on their ORCID ID and the clause identifier.',
      responses: {
        '200': {
          description:
            'User found and their consent status for the specified clause.',
          content: {
            'application/json': {
              schema: {
                $ref: getSchemaPath(UserDecidedOnClauseDto),
              },
            },
          },
        },
        '404': {
          description:
            'User with the given ORCID ID Not Found or no decisions at all found for the user and clause.',
          content: {
            'application/json': {
              schema: {
                $ref: getSchemaPath(HttpExceptionBody),
              },
            },
          },
        },
      },
    }),
    ApiNotFoundResponse({
      type: NotFoundException,
    }),
  );
