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

export type OrcidPermissionGrantedDomainEvent = DomainEvent<
  typeof OrcidPermissionGrantedType,
  {
    orcidId: string;
    permission: Permission;
    timestamp: Date;
  }
>;

export const UserConsentDecider: Decider<
  UserConsentState,
  GrantConsentDeciderCommand,
  OrcidPermissionGrantedDomainEvent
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
    }
    return state;
  },

  decide: (command, state) => {
    const hasConsent = state.grantedPermissions.some(
      (p) => p.identifier === command.permission.identifier,
    );
    if (hasConsent) {
      return []; // Idempotent: already granted
    }

    return {
      type: OrcidPermissionGrantedType,
      data: {
        orcidId: command.orcidId,
        permission: command.permission,
        timestamp: command.timestamp,
      },
    };
  },
};
