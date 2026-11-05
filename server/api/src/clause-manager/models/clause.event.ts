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
const ClauseDeletedEvent = defineEvent<'ClauseDeleted', ClauseDeletedEventData>(
  'ClauseDeleted',
);

/**
 * `clauseHash` (see clause-hash.ts) fingerprints the clause wording at decision
 * time. Absent on events recorded before it was introduced.
 */
type ConsentDecisionData = {
  orcidId: string;
  timestamp: number;
  clause_id: string;
  clauseHash?: string;
};

const UserGrantedConsentEvent = defineEvent<
  'UserGrantedConsent',
  ConsentDecisionData
>('UserGrantedConsent');

const UserRevokedConsentEvent = defineEvent<
  'UserRevokedConsent',
  ConsentDecisionData
>('UserRevokedConsent');

export const ClauseEvents = {
  Created: ClauseCreatedEvent,
  Deleted: ClauseDeletedEvent,
  Modified: ClauseModifiedEvent,
  UserGranted: UserGrantedConsentEvent,
  UserRevoked: UserRevokedConsentEvent,
};

export type ClauseEvents = (typeof ClauseEvents)[keyof typeof ClauseEvents];
