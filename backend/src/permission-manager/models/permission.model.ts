import { defineModel, DomainEventOf } from '@biocomputingup/nestjs-kurrent';
import { Injectable } from '@nestjs/common';
import {
  PermissionCreatedEvent,
  PermissionDeletedEvent,
  PermissionModifiedEvent,
  UserGrantedConsentEvent,
  UserRevokedConsentEvent,
} from './permission.event';

export type PermissionAggregate = {
  identifier: string;
  name: string;
  description: string;
  isDeleted: boolean;
};

@Injectable()
export class PermissionModel extends defineModel({
  name: 'permission',
  initialState: (): PermissionAggregate => ({
    identifier: '',
    name: '',
    description: '',
    isDeleted: true,
  }),
  operations: {
    create: (state, identifier: string, name: string, description: string) => {
      if (state.identifier) {
        throw new Error('Permission already exists');
      }
      return PermissionCreatedEvent.create({ identifier, name, description });
    },
    modify: (state, name: string, description: string) => {
      if (!state.identifier) throw new Error('Permission does not exist');
      if (state.isDeleted) throw new Error('Permission is deleted');
      const result = PermissionModifiedEvent.create({
        identifier: state.identifier,
        name,
        description,
        onTimestamp: Date.now(),
      });
      return result;
    },
    delete: (state) => {
      if (!state.identifier) throw new Error('Permission does not exist');
      if (state.isDeleted) throw new Error('Permission is already deleted');
      return PermissionDeletedEvent.create({
        identifier: state.identifier,
        onTimestamp: Date.now(),
      });
    },
    grantUserConsent: (state, orcidId: string, timestamp: number) => {
      if (!state.identifier) throw new Error('Permission does not exist');
      if (state.isDeleted) throw new Error('Permission is deleted');

      return UserGrantedConsentEvent.create({ orcidId, timestamp });
    },
    revokeUserConsent: (state, orcidId: string, timestamp: number) => {
      if (!state.identifier) throw new Error('Permission does not exist');

      return UserRevokedConsentEvent.create({ orcidId, timestamp });
    },
  },
  reducers: {
    PermissionCreated: (
      state,
      event: DomainEventOf<typeof PermissionCreatedEvent>,
    ) => {
      return {
        ...state,
        identifier: event.data.identifier,
        name: event.data.name,
        description: event.data.description,
        isDeleted: false,
      };
    },
    PermissionModified: (
      state,
      event: DomainEventOf<typeof PermissionModifiedEvent>,
    ) => {
      return {
        ...state,
        name: event.data.name ?? state.name,
        description: event.data.description ?? state.description,
      };
    },
    PermissionDeleted: (
      state,
      event: DomainEventOf<typeof PermissionDeletedEvent>,
    ) => {
      return {
        ...state,
        isDeleted: true,
      };
    },
  },
}) {}
