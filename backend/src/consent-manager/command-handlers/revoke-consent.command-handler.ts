import { Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RevokeConsentCommand } from '../commands/revoke-consent.command';
import {
  EventSourcedRepository,
  DomainEvent,
} from '@biocomputingup/nestjs-kurrent';
import { UserConsentAggregate } from '../user-consent.aggregate';
import { RevokeConsent, UserConsentDecider } from '../user-consent.decider';

@CommandHandler(RevokeConsentCommand)
export class RevokeConsentCommandHandler
  implements ICommandHandler<RevokeConsentCommand>
{
  private readonly logger = new Logger(RevokeConsentCommandHandler.name);

  constructor(private readonly repository: EventSourcedRepository) {}

  async execute(command: RevokeConsentCommand): Promise<DomainEvent[]> {
    this.logger.debug(
      `Received RevokeConsentCommand: ${JSON.stringify(command)}`,
    );
    const { orcidId, permissionIdentifier, timestamp } = command;
    const streamId = UserConsentAggregate.getStream(orcidId);

    const revokeConsent: RevokeConsent = {
      type: 'RevokeConsent',
      orcidId,
      permissionIdentifier,
      timestamp,
    };

    const result = await this.repository.loadAndExecuteDecider(
      streamId,
      UserConsentDecider,
      revokeConsent,
    );

    this.logger.debug(
      `Events appended to stream '${streamId}' successfully: ${JSON.stringify(result.events)}`,
    );
    return result.events;
  }
}
