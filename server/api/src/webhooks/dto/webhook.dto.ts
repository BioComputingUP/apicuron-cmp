import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';
import { ClauseIdentifierRegex } from '../../consent-manager/dto/grant-consent.dto';
import {
  ALL_WEBHOOK_EVENT_TYPES,
  DEFAULT_WEBHOOK_EVENT_TYPES,
  type WebhookEventType,
} from '../webhook-events';

export class CreateWebhookDto {
  @ApiProperty({ example: 'https://apicuron.org/hooks/cmp' })
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
    require_tld: false,
  })
  @MaxLength(2048)
  url: string;

  @ApiPropertyOptional({
    enum: ALL_WEBHOOK_EVENT_TYPES,
    isArray: true,
    default: DEFAULT_WEBHOOK_EVENT_TYPES,
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(ALL_WEBHOOK_EVENT_TYPES, { each: true })
  events?: WebhookEventType[];

  @ApiPropertyOptional({
    description: 'Only deliver events for these clauses (omit/empty = all)',
    type: [String],
    example: ['share-with-apicuron'],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @Matches(ClauseIdentifierRegex, { each: true })
  clauses?: string[];

  @ApiPropertyOptional({ example: 'APICURON' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpdateWebhookDto extends PartialType(CreateWebhookDto) {}

export class WebhookDto {
  @ApiProperty() id: string;
  @ApiProperty() url: string;
  @ApiProperty({ enum: ALL_WEBHOOK_EVENT_TYPES, isArray: true })
  events: string[];
  @ApiProperty({ type: [String], nullable: true }) clauses: string[] | null;
  @ApiProperty({ nullable: true }) description: string | null;
  @ApiProperty() enabled: boolean;
  @ApiProperty() createdBy: string;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}

export class WebhookWithSecretDto extends WebhookDto {
  @ApiProperty({ description: 'Signing secret. Only returned once.' })
  secret: string;
}

export class WebhookDeliveryDto {
  @ApiProperty() id: string;
  @ApiProperty() eventId: string;
  @ApiProperty() eventType: string;
  @ApiProperty({ enum: ['pending', 'succeeded', 'failed'] }) status: string;
  @ApiProperty() attempts: number;
  @ApiProperty({ nullable: true }) nextAttemptAt: Date | null;
  @ApiProperty({ nullable: true }) lastAttemptAt: Date | null;
  @ApiProperty({ nullable: true }) responseStatus: number | null;
  @ApiProperty({ nullable: true }) lastError: string | null;
  @ApiProperty() createdAt: Date;
}

export class WebhookTestResultDto {
  @ApiProperty() ok: boolean;
  @ApiProperty({ nullable: true }) status: number | null;
  @ApiProperty({ nullable: true }) error: string | null;
}
