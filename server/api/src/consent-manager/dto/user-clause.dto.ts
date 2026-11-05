import {
  ApiProperty,
  ApiResponseProperty,
  ApiSchema,
  IntersectionType,
} from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { ClauseDto, ClauseIdentifierRegex } from './grant-consent.dto';
import { IsOrcid, OrcidRegex } from 'src/util/orcid-checksum';
import { IsNotEmpty, IsString, Matches, ValidateNested } from 'class-validator';
import { ConsentStatus } from 'src/database/types';

@ApiSchema({
  description: 'An object identifying the user (using ORCID ID)',
})
export class UserIdentifierDto {
  @ApiProperty({
    example: '0000-0002-1825-0097',
    description: 'The ORCID ID of the user',
    pattern: OrcidRegex.source,
    required: true,
    type: String,
  })
  @Expose()
  @IsString()
  @IsOrcid()
  orcid: string;
}

export class ClauseIdDto {
  @ApiProperty({
    example: 'send-personal-data-to-third-party',
    description: 'A unique identifier for a clause',
    type: String,
    pattern: ClauseIdentifierRegex.source,
    required: true,
  })
  @IsString()
  @Matches(ClauseIdentifierRegex)
  clause_id: string;
}

export class ClauseUserIdDto extends IntersectionType(
  UserIdentifierDto,
  ClauseIdDto,
) {}

export class ClauseDecisionDto {
  @IsNotEmpty()
  @Type(() => ClauseDto)
  clause: ClauseDto;

  @IsString()
  @IsNotEmpty()
  status: ConsentStatus;

  @IsString()
  @IsNotEmpty()
  timestamp: Date;
}

export class UserClauseDecisionsDto {
  @ApiProperty({
    type: UserIdentifierDto,
  })
  @Type(() => UserIdentifierDto)
  user: UserIdentifierDto;

  @ApiProperty({
    type: [ClauseDecisionDto],
    description: 'List of decided Clauses the user has made a decision about',
  })
  @Type(() => ClauseDecisionDto)
  @ValidateNested()
  decisions: ClauseDecisionDto[];
}

export class DataWrapper<T> {
  data: T;
}

export class UserDecidedOnClauseDto {
  @ApiProperty({
    type: UserIdentifierDto,
    readOnly: true,
  })
  @Expose()
  @Type(() => UserIdentifierDto)
  user: UserIdentifierDto;

  @ApiProperty({
    required: false,
    readOnly: true,
    type: ClauseDto,
    description: 'Clause can be null if not granted',
  })
  @Expose()
  @Type(() => ClauseDto)
  clause?: ClauseDto | null;

  @ApiResponseProperty({
    type: Number,
  })
  @Expose()
  status: ConsentStatus;
}

/** One entry of GET /consent/:clause_id: a user's latest decision on the clause. */
export class ClauseUserDecisionDto {
  @ApiProperty({ example: '0000-0002-1825-0097', pattern: OrcidRegex.source })
  orcid: string;

  @ApiProperty({ enum: [0, 1], description: '1 = granted, 0 = revoked' })
  status: ConsentStatus;

  @ApiProperty({ type: Date })
  timestamp: Date;
}
