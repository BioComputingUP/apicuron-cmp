import {
  UserGrantedConsentEvent,
  UserRevokedConsentEvent,
  PermissionCreatedEvent,
  PermissionDeletedEvent,
} from './permission.event';
import { PermissionModel } from './permission.model';
import { Decider } from '@biocomputingup/nestjs-kurrent';

describe('PermissionModel', () => {
  let model: PermissionModel;
  let decider: Decider<any, any, any>;

  beforeEach(() => {
    // In a real nestjs app this is injected, but we can just instantiate it for unit tests.
    decider = PermissionModel.decider;
  });

  describe('User Consent Operations', () => {
    it('should allow granting consent to an active permission', () => {
      // 1. Arrange state
      let state = decider.initialState();
      state = decider.evolve(
        state,
        PermissionCreatedEvent.create({
          identifier: 'perm-1',
          name: 'Perm 1',
          description: 'desc',
        }),
      );

      // 2. Act
      const events = decider.decide(
        { type: 'grantUserConsent', args: ['orcid-123', 1234567890] },
        state,
      );

      // 3. Assert
      expect(events).toEqual(
        UserGrantedConsentEvent.create({
          orcidId: 'orcid-123',
          timestamp: 1234567890,
        }),
      );
    });

    it('should reject granting consent if permission does not exist', () => {
      const state = decider.initialState();

      expect(() => {
        decider.decide(
          { type: 'grantUserConsent', args: ['orcid-123', 1234567890] },
          state,
        );
      }).toThrow('Permission does not exist');
    });

    it('should reject granting consent if permission is deleted', () => {
      let state = decider.initialState();
      state = decider.evolve(
        state,
        PermissionCreatedEvent.create({
          identifier: 'perm-1',
          name: 'Perm 1',
          description: 'desc',
        }),
      );
      state = decider.evolve(
        state,
        PermissionDeletedEvent.create({
          identifier: 'perm-1',
          onTimestamp: 1234567890,
        }),
      );

      expect(() => {
        decider.decide(
          { type: 'grantUserConsent', args: ['orcid-123', 1234567890] },
          state,
        );
      }).toThrow('Permission is deleted');
    });

    it('should allow revoking consent from an active permission', () => {
      let state = decider.initialState();
      state = decider.evolve(
        state,
        PermissionCreatedEvent.create({
          identifier: 'perm-1',
          name: 'Perm 1',
          description: 'desc',
        }),
      );

      const events = decider.decide(
        { type: 'revokeUserConsent', args: ['orcid-123', 1234567890] },
        state,
      );

      expect(events).toEqual(
        UserRevokedConsentEvent.create({
          orcidId: 'orcid-123',
          timestamp: 1234567890,
        }),
      );
    });
  });
});
