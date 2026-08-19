import { ClauseEvents } from './clause.event';
import { ClauseModel } from './clause.model';
import { Decider } from '@biocomputingup/nestjs-kurrent';

describe('PermissionModel', () => {
  let decider: Decider<any, any, any>;

  beforeEach(() => {
    // In a real nestjs app this is injected, but we can just instantiate it for unit tests.
    decider = ClauseModel.decider;
  });

  describe('User Consent Operations', () => {
    it('should allow granting consent to an active permission', () => {
      // 1. Arrange state
      let state = decider.initialState();
      state = decider.evolve(
        state,
        ClauseEvents.Created.create({
          identifier: 'perm-1',
          name: 'Perm 1',
          description: 'desc',
          adminId: 1,
          onTimestamp: 1234567890,
        }),
      );

      // 2. Act
      const events = decider.decide(
        { type: 'grantUserConsent', args: ['orcid-123', 1234567890] },
        state,
      );

      // 3. Assert
      expect(events).toEqual(
        ClauseEvents.UserGranted.create({
          orcidId: 'orcid-123',
          timestamp: 1234567890,
          clause_id: 'perm-1',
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
        ClauseEvents.Created.create({
          identifier: 'perm-1',
          name: 'Perm 1',
          description: 'desc',
          adminId: 1,
          onTimestamp: 1234567890,
        }),
      );
      state = decider.evolve(
        state,
        ClauseEvents.Deleted.create({
          identifier: 'perm-1',
          onTimestamp: 1234567890,
          adminId: 1,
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
        ClauseEvents.Created.create({
          identifier: 'perm-1',
          name: 'Perm 1',
          description: 'desc',
          adminId: 1,
          onTimestamp: 1234567890,
        }),
      );

      const events = decider.decide(
        { type: 'revokeUserConsent', args: ['orcid-123', 1234567890] },
        state,
      );

      expect(events).toEqual(
        ClauseEvents.UserRevoked.create({
          orcidId: 'orcid-123',
          timestamp: 1234567890,
          clause_id: 'perm-1',
        }),
      );
    });
  });
});
