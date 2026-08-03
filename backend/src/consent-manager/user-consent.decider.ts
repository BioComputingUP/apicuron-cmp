import { Decider, DomainEvent } from '@biocomputingup/nestjs-kurrent';
import {
  Permission,
  OrcidPermissionGrantedType,
} from './events/permission-granted';

export interface UserConsentState {
  orcidId: string;
  grantedPermissions: Permission[];
}

export type GrantConsentDeciderCommand = {
  type: 'GrantConsent';
  orcidId: string;
  permission: Permission;
  timestamp: Date;
};

export type RevokeConsentDeciderCommand = {
  type: 'RevokeConsent';
  orcidId: string;
  permissionIdentifier: string;
  timestamp: Date;
};

export type OrcidPermissionGrantedDomainEvent = DomainEvent<
  typeof OrcidPermissionGrantedType,
  {
    orcidId: string;
    permission: Permission;
    timestamp: Date;
  }
>;

export const OrcidPermissionRevokedType = 'OrcidConsentRevokedV1';
export type OrcidPermissionRevokedDomainEvent = DomainEvent<
  typeof OrcidPermissionRevokedType,
  {
    orcidId: string;
    permissionIdentifier: string;
    timestamp: Date;
  }
>;

export const UserConsentDecider: Decider<
  UserConsentState,
  GrantConsentDeciderCommand | RevokeConsentDeciderCommand,
  OrcidPermissionGrantedDomainEvent | OrcidPermissionRevokedDomainEvent
> = {
  initialState: () => ({
    orcidId: '',
    grantedPermissions: [],
  }),

  evolve: (state, event) => {
    if (event.type === OrcidPermissionGrantedType) {
      const data = event.data as {
        orcidId: string;
        permission: Permission;
        timestamp: Date;
      };
      const exists = state.grantedPermissions.some(
        (p) => p.identifier === data.permission.identifier,
      );
      return {
        orcidId: data.orcidId,
        grantedPermissions: exists
          ? state.grantedPermissions
          : [...state.grantedPermissions, data.permission],
      };
    } else if (event.type === OrcidPermissionRevokedType) {
      const data = event.data as { orcidId: string; permissionIdentifier: string };
      return {
        orcidId: data.orcidId,
        grantedPermissions: state.grantedPermissions.filter(
          (p) => p.identifier !== data.permissionIdentifier
        ),
      };
    }
    return state;
  },

  decide: (command, state) => {
    if (command.type === 'RevokeConsent') {
      const hasConsent = state.grantedPermissions.some(
        (p) => p.identifier === command.permissionIdentifier,
      );
      if (!hasConsent) return []; // Idempotent: already revoked or never granted

      return {
        type: OrcidPermissionRevokedType,
        data: {
          orcidId: command.orcidId,
          permissionIdentifier: command.permissionIdentifier,
          timestamp: command.timestamp,
        }
      };
    }

    const hasConsent = state.grantedPermissions.some(
      (p) => p.identifier === command.permission.identifier,
    );
    if (hasConsent) {
      return []; // Idempotent: already granted
    }

    return {
      type: OrcidPermissionGrantedType,
      data: {
        orcidId: (command as GrantConsentDeciderCommand).orcidId,
        permission: (command as GrantConsentDeciderCommand).permission,
        timestamp: (command as GrantConsentDeciderCommand).timestamp,
      },
    };
  },
};
