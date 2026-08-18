import { defineModel, DomainEventOf } from '@biocomputingup/nestjs-kurrent';
import { Injectable } from '@nestjs/common';
import { ClauseEvents } from './permission.event';

export type ClauseAggregate = {
  identifier: string;
  name: string;
  description: string;
  isDeleted: boolean;
};

@Injectable()
export class ClauseModel extends defineModel({
  name: 'clause',
  initialState: (): ClauseAggregate => ({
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
      return ClauseEvents.Created.create({ identifier, name, description });
    },
    modify: (state, name: string, description: string) => {
      if (!state.identifier) throw new Error('Permission does not exist');
      if (state.isDeleted) throw new Error('Permission is deleted');
      const result = ClauseEvents.Modified.create({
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
      return ClauseEvents.Deleted.create({
        identifier: state.identifier,
        onTimestamp: Date.now(),
      });
    },
    grantUserConsent: (state, orcidId: string, timestamp: number) => {
      if (!state.identifier) throw new Error('Permission does not exist');
      if (state.isDeleted) throw new Error('Permission is deleted');

      return ClauseEvents.UserGranted.create({
        orcidId,
        timestamp,
        clause_id: state.identifier,
      });
    },
    revokeUserConsent: (state, orcidId: string, timestamp: number) => {
      if (!state.identifier) throw new Error('Permission does not exist');
      if (state.isDeleted) throw new Error('Permission is deleted');

      return ClauseEvents.UserRevoked.create({
        orcidId,
        timestamp,
        clause_id: state.identifier,
      });
    },
  },
  reducers: {
    PermissionCreated: (
      state,
      event: DomainEventOf<typeof ClauseEvents.Created>,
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
      event: DomainEventOf<typeof ClauseEvents.Modified>,
    ) => {
      return {
        ...state,
        name: event.data.name ?? state.name,
        description: event.data.description ?? state.description,
      };
    },
    PermissionDeleted: (
      state,
      event: DomainEventOf<typeof ClauseEvents.Deleted>,
    ) => {
      return {
        ...state,
        isDeleted: true,
      };
    },
  },
}) {}
