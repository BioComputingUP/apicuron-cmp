import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SetupDto {
  @ApiProperty()
  @IsString()
  @MinLength(4)
  username!: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  password!: string;
}

export class LoginDto {
  @ApiProperty()
  @IsString()
  username!: string;

  @ApiProperty()
  @IsString()
  password!: string;
}

export class SetupResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  username!: string;
}

export class LoginResponseDto {
  @ApiProperty()
  access_token!: string;
}

export class NeedsSetupResponseDto {
  @ApiProperty()
  needsSetup!: boolean;
}

