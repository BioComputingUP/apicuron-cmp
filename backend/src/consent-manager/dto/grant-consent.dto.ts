import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { IsNotEmpty, IsString, ValidateNested } from 'class-validator';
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

export class OrcidGrantConsentDto {
  @ApiProperty({
    example: '0000-0002-2472-5685',
    description: 'The ORCID iD of the user granting consent',
  })
  @IsOrcid()
  @IsString()
  @IsNotEmpty()
  orcidId: string;

  @ApiProperty({
    type: ClauseDto,
    description: 'The clause being granted',
  })
  @ValidateNested()
  @IsNotEmpty()
  clause: ClauseDto;
}
