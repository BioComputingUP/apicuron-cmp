import { Injectable } from '@nestjs/common';
import { defineModel } from '@biocomputingup/nestjs-kurrent';
import {
  Permission,
  OrcidPermissionGrantedType,
} from '../events/permission-granted';
import {
  OrcidPermissionGrantedDomainEvent,
  OrcidPermissionRevokedDomainEvent,
  OrcidPermissionRevokedType,
} from '../user-consent.decider';

@Injectable()
export class UserConsentModel extends defineModel({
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
    revokeConsent: (
      state,
      orcidId: string,
      permissionIdentifier: string,
      timestamp: Date
    ): OrcidPermissionRevokedDomainEvent | [] => {
      const hasConsent = state.grantedPermissions.some(
        (p) => p.identifier === permissionIdentifier
      );
      if (!hasConsent) return []; // Idempotent

      return {
        type: OrcidPermissionRevokedType,
        data: {
          orcidId,
          permissionIdentifier,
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
    [OrcidPermissionRevokedType]: (
      state,
      event: OrcidPermissionRevokedDomainEvent
    ) => {
      return {
        orcidId: event.data.orcidId,
        grantedPermissions: state.grantedPermissions.filter(
          (p) => p.identifier !== event.data.permissionIdentifier
        ),
      };
    },
  },
}) {}
