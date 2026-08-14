import { defineEvent } from '@biocomputingup/nestjs-kurrent';

export const PermissionCreatedEvent = defineEvent<
  'PermissionCreated',
  { identifier: string; name: string; description: string }
>('PermissionCreated');

export const PermissionModifiedEvent = defineEvent<
  'PermissionModified',
  Partial<{ name: string; description: string }> & {
    onTimestamp: number;
    identifier: string;
  }
>('PermissionModified');

type PermissionDeletedEventData = { identifier: string; onTimestamp: number };
export const PermissionDeletedEvent = defineEvent<
  'PermissionDeleted',
  PermissionDeletedEventData
>('PermissionDeleted');

export const UserGrantedConsentEvent = defineEvent<
  'UserGrantedConsent',
  { orcidId: string; timestamp: number }
>('UserGrantedConsent');

export const UserRevokedConsentEvent = defineEvent<
  'UserRevokedConsent',
  { orcidId: string; timestamp: number }
>('UserRevokedConsent');
