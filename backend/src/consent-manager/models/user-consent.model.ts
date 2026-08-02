import { defineModel } from '@biocomputingup/nestjs-kurrent';
import {
  Permission,
  OrcidPermissionGrantedType,
} from '../events/permission-granted';
import { OrcidPermissionGrantedDomainEvent } from '../user-consent.decider';

export const UserConsentModel = defineModel({
  name: 'user-consent',
  initialState: () => ({
    orcidId: '',
    grantedPermissions: [] as Permission[],
  }),

  operations: {
    grantConsent: (
      state,
      orcidId: string,
      permission: Permission,
      timestamp: Date
    ): OrcidPermissionGrantedDomainEvent | [] => {
      const hasConsent = state.grantedPermissions.some(
        (p) => p.identifier === permission.identifier
      );
      if (hasConsent) {
        return []; // Idempotent: already granted
      }

      return {
        type: OrcidPermissionGrantedType,
        data: {
          orcidId,
          permission,
          timestamp,
        },
      };
    },
  },

  reducers: {
    [OrcidPermissionGrantedType]: (
      state,
      event: OrcidPermissionGrantedDomainEvent
    ) => {
      const exists = state.grantedPermissions.some(
        (p) => p.identifier === event.data.permission.identifier
      );
      return {
        orcidId: event.data.orcidId,
        grantedPermissions: exists
          ? state.grantedPermissions
          : [...state.grantedPermissions, event.data.permission],
      };
    },
  },
});
