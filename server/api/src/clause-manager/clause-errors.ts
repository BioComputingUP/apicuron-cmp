import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

/** Error messages thrown by ClauseModel operations. */
export const ClauseErrors = {
  AlreadyExists: 'Clause already exists',
  DoesNotExist: 'Clause does not exist',
  IsDeleted: 'Clause is deleted',
  AlreadyDeleted: 'Clause is already deleted',
  InvalidOrcid: 'Invalid ORCID ID',
} as const;

/**
 * Maps domain errors raised by the clause aggregate to HTTP errors, so clients
 * get 4xx responses for business-rule violations instead of a generic 500.
 */
export function toClauseHttpError(
  error: unknown,
  fallbackMessage: string,
): HttpException {
  if (error instanceof HttpException) return error;
  const message = error instanceof Error ? error.message : String(error);
  switch (message) {
    case ClauseErrors.DoesNotExist:
      return new NotFoundException(message);
    case ClauseErrors.AlreadyExists:
      return new ConflictException(message);
    case ClauseErrors.IsDeleted:
    case ClauseErrors.AlreadyDeleted:
    case ClauseErrors.InvalidOrcid:
      return new BadRequestException(message);
    default:
      return new InternalServerErrorException(fallbackMessage);
  }
}
