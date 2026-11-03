import { clauseContentHash } from './clause-hash';
import {
  Decider,
  DomainEvent,
  RecordedEvent,
} from '@biocomputingup/nestjs-kurrent';
import { ClauseEvents } from './clause.event';
import { ClauseModel } from './clause.model';

describe('ClauseModel', () => {
  let decider: Decider<unknown, unknown, DomainEvent, RecordedEvent>;

  beforeEach(() => {
    // In a real nestjs app this is injected, but we can just instantiate it for unit tests.
    decider = ClauseModel.decider;
  });

  describe('User Consent Operations', () => {
    it('should allow granting consent to an active clause', () => {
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
        { type: 'grantUserConsent', args: ['0000-0002-1825-0097', 1234567890] },
        state,
      );

      // 3. Assert
      expect(events).toEqual(
        ClauseEvents.UserGranted.create({
          orcidId: '0000-0002-1825-0097',
          timestamp: 1234567890,
          clause_id: 'perm-1',
          clauseHash: clauseContentHash('Perm 1', 'desc'),
        }),
      );
    });

    it('should reject granting consent if clause does not exist', () => {
      const state = decider.initialState();

      expect(() => {
        decider.decide(
          {
            type: 'grantUserConsent',
            args: ['0000-0002-1825-0097', 1234567890],
          },
          state,
        );
      }).toThrow('Clause does not exist');
    });

    it('should reject granting consent if clause is deleted', () => {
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
          {
            type: 'grantUserConsent',
            args: ['0000-0002-1825-0097', 1234567890],
          },
          state,
        );
      }).toThrow('Clause is deleted');
    });

    it('should reject granting consent if ORCID ID is invalid', () => {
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

      expect(() => {
        decider.decide(
          { type: 'grantUserConsent', args: ['invalid-orcid', 1234567890] },
          state,
        );
      }).toThrow('Invalid ORCID ID');
    });

    it('should allow revoking consent from an active clause', () => {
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
        {
          type: 'revokeUserConsent',
          args: ['0000-0002-1825-0097', 1234567890],
        },
        state,
      );

      expect(events).toEqual(
        ClauseEvents.UserRevoked.create({
          orcidId: '0000-0002-1825-0097',
          timestamp: 1234567890,
          clause_id: 'perm-1',
          clauseHash: clauseContentHash('Perm 1', 'desc'),
        }),
      );
    });

    it('should reject revoking consent if ORCID ID is invalid', () => {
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

      expect(() => {
        decider.decide(
          { type: 'revokeUserConsent', args: ['invalid-orcid', 1234567890] },
          state,
        );
      }).toThrow('Invalid ORCID ID');
    });
  });
});
