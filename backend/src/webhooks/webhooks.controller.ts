import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { User } from '../admin-auth/current-admin.decorator';
import type { JwtPayload } from '../auth/auth.types';
import { Authenticated } from '../auth/decorators/authenticated.decorator';
import {
  CreateWebhookDto,
  UpdateWebhookDto,
  WebhookDeliveryDto,
  WebhookDto,
  WebhookTestResultDto,
  WebhookWithSecretDto,
} from './dto/webhook.dto';
import { WebhooksService } from './webhooks.service';

@ApiTags('Webhooks')
@Controller('webhooks')
@Authenticated()
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Get()
  @ApiOperation({ summary: 'List webhook endpoints' })
  @ApiOkResponse({ type: [WebhookDto] })
  list() {
    return this.webhooks.list();
  }

  @Post()
  @ApiOperation({
    summary: 'Register a webhook endpoint',
    description: 'The signing secret is only returned in this response.',
  })
  @ApiOkResponse({ type: WebhookWithSecretDto })
  create(@Body() dto: CreateWebhookDto, @User() admin: JwtPayload) {
    return this.webhooks.create(dto, admin.sub);
  }

  @Get(':id')
  @ApiOkResponse({ type: WebhookDto })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.webhooks.get(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a webhook endpoint' })
  @ApiOkResponse({ type: WebhookDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWebhookDto,
  ) {
    return this.webhooks.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a webhook endpoint and its delivery log' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.webhooks.remove(id);
  }

  @Post(':id/rotate-secret')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Issue a new signing secret (old one stops working)',
  })
  @ApiOkResponse({ type: WebhookWithSecretDto })
  rotateSecret(@Param('id', ParseUUIDPipe) id: string) {
    return this.webhooks.rotateSecret(id);
  }

  @Post(':id/test')
  @HttpCode(200)
  @ApiOperation({ summary: 'Send a ping event now and return the result' })
  @ApiOkResponse({ type: WebhookTestResultDto })
  test(@Param('id', ParseUUIDPipe) id: string) {
    return this.webhooks.sendTest(id);
  }

  @Get(':id/deliveries')
  @ApiOperation({ summary: 'Delivery log, most recent first' })
  @ApiOkResponse({ type: [WebhookDeliveryDto] })
  deliveries(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit: number,
  ) {
    return this.webhooks.listDeliveries(id, limit);
  }
}
