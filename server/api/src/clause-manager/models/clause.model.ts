import { defineModel, DomainEventOf } from '@biocomputingup/nestjs-kurrent';
import { Injectable } from '@nestjs/common';
import { ClauseEvents } from './clause.event';
import { isValidOrcid } from '../../util/orcid-checksum';
import { ClauseErrors } from '../clause-errors';
import { clauseContentHash } from './clause-hash';

export type ClauseAggregate = {
  identifier: string;
  name: string;
  description: string;
  isDeleted: boolean;
  createdByAdminId?: number;
  lastModifiedByAdminId?: number;
  createdOn?: number;
  lastModifiedOn?: number;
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
    create: (
      state,
      identifier: string,
      name: string,
      description: string,
      adminId: number,
    ) => {
      if (state.identifier) {
        throw new Error(ClauseErrors.AlreadyExists);
      }
      return ClauseEvents.Created.create({
        identifier,
        name,
        description,
        adminId: adminId,
        onTimestamp: Date.now(),
      });
    },
    modify: (
      state,
      name: string | undefined,
      description: string | undefined,
      adminId: number,
    ) => {
      if (!state.identifier) throw new Error(ClauseErrors.DoesNotExist);
      if (state.isDeleted) throw new Error(ClauseErrors.IsDeleted);
      const result = ClauseEvents.Modified.create({
        identifier: state.identifier,
        name,
        description,
        onTimestamp: Date.now(),
        adminId: adminId,
      });
      return result;
    },
    delete: (state, adminId: number) => {
      if (!state.identifier) throw new Error(ClauseErrors.DoesNotExist);
      if (state.isDeleted) throw new Error(ClauseErrors.AlreadyDeleted);
      return ClauseEvents.Deleted.create({
        identifier: state.identifier,
        onTimestamp: Date.now(),
        adminId: adminId,
      });
    },
    grantUserConsent: (state, orcidId: string, timestamp: number) => {
      if (!state.identifier) throw new Error(ClauseErrors.DoesNotExist);
      if (state.isDeleted) throw new Error(ClauseErrors.IsDeleted);
      if (!isValidOrcid(orcidId)) {
        throw new Error(ClauseErrors.InvalidOrcid);
      }

      return ClauseEvents.UserGranted.create({
        orcidId,
        timestamp,
        clause_id: state.identifier,
        clauseHash: clauseContentHash(state.name, state.description),
      });
    },
    revokeUserConsent: (state, orcidId: string, timestamp: number) => {
      if (!state.identifier) throw new Error(ClauseErrors.DoesNotExist);
      if (state.isDeleted) throw new Error(ClauseErrors.IsDeleted);
      if (!isValidOrcid(orcidId)) {
        throw new Error(ClauseErrors.InvalidOrcid);
      }

      return ClauseEvents.UserRevoked.create({
        orcidId,
        timestamp,
        clause_id: state.identifier,
        clauseHash: clauseContentHash(state.name, state.description),
      });
    },
  },
  reducers: {
    ClauseCreated: (
      state,
      event: DomainEventOf<typeof ClauseEvents.Created>,
    ) => {
      return {
        ...state,
        identifier: event.data.identifier,
        name: event.data.name,
        description: event.data.description,
        isDeleted: false,
        createdByAdminId: event.data.adminId,
        createdOn: event.data.onTimestamp,
        lastModifiedByAdminId: event.data.adminId,
        lastModifiedOn: event.data.onTimestamp,
      };
    },
    ClauseModified: (
      state,
      event: DomainEventOf<typeof ClauseEvents.Modified>,
    ) => {
      return {
        ...state,
        name: event.data.name ?? state.name,
        description: event.data.description ?? state.description,
        lastModifiedByAdminId: event.data.adminId,
        lastModifiedOn: event.data.onTimestamp,
      };
    },
    ClauseDeleted: (
      state,
      event: DomainEventOf<typeof ClauseEvents.Deleted>,
    ) => {
      return {
        ...state,
        isDeleted: true,
        lastModifiedByAdminId: event.data.adminId,
        lastModifiedOn: event.data.onTimestamp,
      };
    },
  },
}) {}
