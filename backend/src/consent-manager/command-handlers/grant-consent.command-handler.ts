import { Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { GrantConsentCommand } from '../commands/grant-consent.command';
import {
  EventSourcedRepository,
  DomainEvent,
} from '@biocomputingup/nestjs-kurrent';
import { UserConsentAggregate } from '../user-consent.aggregate';
import { UserConsentDecider } from '../user-consent.decider';

@CommandHandler(GrantConsentCommand)
export class GrantConsentCommandHandler
  implements ICommandHandler<GrantConsentCommand>
{
  private readonly logger = new Logger(GrantConsentCommandHandler.name);

  constructor(private readonly repository: EventSourcedRepository) {}

  async execute(command: GrantConsentCommand): Promise<DomainEvent[]> {
    this.logger.debug(
      `Received GrantConsentCommand: ${JSON.stringify(command)}`,
    );
    const { orcidId, permission, timestamp } = command;
    const streamId = UserConsentAggregate.getStream(orcidId);

    const result = await this.repository.loadAndExecuteDecider(
      streamId,
      UserConsentDecider,
      {
        type: 'GrantConsent',
        orcidId,
        permission,
        timestamp,
      },
    );

    this.logger.debug(
      `Events appended to stream '${streamId}' successfully: ${JSON.stringify(result.events)}`,
    );
    return result.events;
  }
}
