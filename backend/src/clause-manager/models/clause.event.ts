import { defineEvent } from '@biocomputingup/nestjs-kurrent';

const ClauseCreatedEvent = defineEvent<
  'ClauseCreated',
  {
    identifier: string;
    name: string;
    description: string;
    adminId: number;
    onTimestamp: number;
  }
>('ClauseCreated');

const ClauseModifiedEvent = defineEvent<
  'ClauseModified',
  Partial<{ name: string; description: string }> & {
    onTimestamp: number;
    identifier: string;
    adminId: number;
  }
>('ClauseModified');

type ClauseDeletedEventData = {
  identifier: string;
  onTimestamp: number;
  adminId: number;
};
const PermissionDeletedEvent = defineEvent<
  'ClauseDeleted',
  ClauseDeletedEventData
>('ClauseDeleted');

const UserGrantedConsentEvent = defineEvent<
  'UserGrantedConsent',
  { orcidId: string; timestamp: number; clause_id: string }
>('UserGrantedConsent');

const UserRevokedConsentEvent = defineEvent<
  'UserRevokedConsent',
  { orcidId: string; timestamp: number; clause_id: string }
>('UserRevokedConsent');

export const ClauseEvents = {
  Created: ClauseCreatedEvent,
  Deleted: PermissionDeletedEvent,
  Modified: ClauseModifiedEvent,
  UserGranted: UserGrantedConsentEvent,
  UserRevoked: UserRevokedConsentEvent,
};

export type ClauseEvents = (typeof ClauseEvents)[keyof typeof ClauseEvents];
