import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { IsOrcid } from 'src/util/orcid-checksum';

export const exampleClauseDto = {
  name: 'Send personal data to third party',
  description: 'Allows sending personal data to a third party.',
  identifier: 'send-personal-data-to-third-party',
} as const;
export class ClauseDto {
  @ApiProperty({
    example: exampleClauseDto.name,
    description: 'The name of the clause',
  })
  @IsString()
  @IsNotEmpty()
  @Expose()
  name: string;

  @ApiProperty({
    example: exampleClauseDto.description,
    description: 'A brief description of the clause',
  })
  @IsString()
  @IsNotEmpty()
  @Expose()
  description: string;

  @ApiProperty({
    example: exampleClauseDto.identifier,
    description: 'The unique identifier for the clause',
  })
  @IsString()
  @IsNotEmpty()
  @Expose()
  identifier: string;
}

export const ClauseIdentifierRegex = /^[a-z0-9-]+$/;

/** Body of POST /consent/grant and POST /consent/revoke. */
export class ConsentDecisionRequestDto {
  @ApiProperty({
    example: '0000-0002-1825-0097',
    description: 'The ORCID iD of the signed-in user (must match the token)',
  })
  @IsString()
  @IsNotEmpty()
  @IsOrcid()
  orcidId: string;

  @ApiProperty({
    example: exampleClauseDto.identifier,
    description: 'Identifier of the clause the decision applies to',
    pattern: ClauseIdentifierRegex.source,
  })
  @IsString()
  @Matches(ClauseIdentifierRegex)
  clauseIdentifier: string;
}
