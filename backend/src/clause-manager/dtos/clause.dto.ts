import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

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
