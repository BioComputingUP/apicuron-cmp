import { Injectable } from '@nestjs/common';
import {
  defineModel,
  defineEvent,
  DomainEventOf,
  EventSourcedRepository,
} from '@biocomputingup/nestjs-kurrent';

export const PermissionCreatedEvent = defineEvent<
  'PermissionCreated',
  { identifier: string; name: string; description: string }
>('PermissionCreated');

export const PermissionModifiedEvent = defineEvent<
  'PermissionModified',
  Partial<{ identifier: string; name: string; description: string }>
>('PermissionModified');

type PermissionDeletedEventData = { identifier: string };
export const PermissionDeletedEvent = defineEvent<
  'PermissionDeleted',
  PermissionDeletedEventData
>('PermissionDeleted');

@Injectable()
export class PermissionModel extends defineModel({
  name: 'permission',
  initialState: () => ({
    identifier: '',
    name: '',
    description: '',
    isDeleted: false,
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
      return PermissionModifiedEvent.create({
        identifier: state.identifier,
        name,
        description,
      });
    },
    delete: (state) => {
      if (!state.identifier) throw new Error('Permission does not exist');
      if (state.isDeleted) throw new Error('Permission is already deleted');
      return PermissionDeletedEvent.create({ identifier: state.identifier });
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
