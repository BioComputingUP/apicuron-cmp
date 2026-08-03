import { Logger, BadRequestException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { GrantConsentCommand } from '../commands/grant-consent.command';
import {
  EventSourcedRepository,
  DomainEvent,
} from '@biocomputingup/nestjs-kurrent';
import { UserConsentAggregate } from '../user-consent.aggregate';
import { GrantConsent, UserConsentDecider } from '../user-consent.decider';
import { PermissionModel } from '../../permission-manager/models/permission.model';

@CommandHandler(GrantConsentCommand)
export class GrantConsentCommandHandler
  implements ICommandHandler<GrantConsentCommand>
{
  private readonly logger = new Logger(GrantConsentCommandHandler.name);

  constructor(
    private readonly repository: EventSourcedRepository,
    private readonly permissionService: PermissionModel,
  ) {}

  async execute(command: GrantConsentCommand): Promise<DomainEvent[]> {
    this.logger.debug(
      `Received GrantConsentCommand: ${JSON.stringify(command)}`,
    );
    const { orcidId, permission, timestamp } = command;

    const permissionState = await this.permissionService.getState(
      permission.identifier,
    );
    if (!permissionState.identifier || permissionState.isDeleted) {
      throw new BadRequestException(
        'Permission does not exist or has been deleted.',
      );
    }

    const streamId = UserConsentAggregate.getStream(orcidId);

    const grantConsent: GrantConsent = {
      type: 'GrantConsent',
      orcidId,
      permission,
      timestamp,
    };
    const result = await this.repository.loadAndExecuteDecider(
      streamId,
      UserConsentDecider,
      grantConsent,
    );

    this.logger.debug(
      `Events appended to stream '${streamId}' successfully: ${JSON.stringify(result.events)}`,
    );
    return result.events;
  }
}
