import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ClauseIdentifierRegex } from '../../consent-manager/dto/grant-consent.dto';

export class GetClausesQueryDto {
  @ApiPropertyOptional({
    description: 'Whether to include deleted clauses in the response',
    type: Boolean,
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  includeDeleted?: boolean;
}

export class ClauseResponseDto {
  @ApiProperty({ description: 'The unique identifier of the clause' })
  identifier: string;

  @ApiProperty({ description: 'The name of the clause' })
  name: string;

  @ApiProperty({ description: 'The description of the clause' })
  description: string;

  @ApiProperty({ description: 'Whether the clause is marked as deleted' })
  isDeleted: boolean;
}

export class CreateClauseDto {
  @ApiProperty({
    example: 'share-with-apicuron',
    description:
      'Stable, URL-safe identifier (lowercase letters, digits, dashes)',
    pattern: ClauseIdentifierRegex.source,
  })
  @IsString()
  @Matches(ClauseIdentifierRegex)
  @MaxLength(100)
  identifier: string;

  @ApiProperty({ example: 'Share my curation activity with APICURON' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiProperty({ description: 'Full text of what the user agrees to' })
  @IsString()
  @IsNotEmpty()
  description: string;
}

export class ModifyClauseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;
}
