import { Decider } from './decider';
import { DomainEvent } from '../events/domain-event';

interface ConsentState {
  orcidId: string;
  permissions: string[];
}

type GrantConsentCommand = {
  type: 'GrantConsent';
  orcidId: string;
  permission: string;
};
type ConsentGrantedEvent = DomainEvent<
  'ConsentGranted',
  { orcidId: string; permission: string }
>;

describe('Pure Decider Pattern', () => {
  const decider: Decider<
    ConsentState,
    GrantConsentCommand,
    ConsentGrantedEvent
  > = {
    initialState: () => ({ orcidId: '', permissions: [] }),
    evolve: (state, event) => {
      if (event.type === 'ConsentGranted') {
        const data = event.data as { orcidId: string; permission: string };
        return {
          orcidId: data.orcidId,
          permissions: state.permissions.includes(data.permission)
            ? state.permissions
            : [...state.permissions, data.permission],
        };
      }
      return state;
    },
    decide: (command, state) => {
      if (state.permissions.includes(command.permission)) {
        return []; // Idempotent: already granted
      }
      return {
        type: 'ConsentGranted',
        data: { orcidId: command.orcidId, permission: command.permission },
      };
    },
  };

  it('should initialize empty state', () => {
    expect(decider.initialState()).toEqual({ orcidId: '', permissions: [] });
  });

  it('should evolve state deterministically when applying events', () => {
    let state = decider.initialState();
    state = decider.evolve(state, {
      type: 'ConsentGranted',
      data: { orcidId: '0000-0001', permission: 'read' },
    });

    expect(state).toEqual({ orcidId: '0000-0001', permissions: ['read'] });

    state = decider.evolve(state, {
      type: 'ConsentGranted',
      data: { orcidId: '0000-0001', permission: 'write' },
    });

    expect(state).toEqual({
      orcidId: '0000-0001',
      permissions: ['read', 'write'],
    });
  });

  it('should decide new events based on command and current state', () => {
    const initialState = decider.initialState();
    const result = decider.decide(
      { type: 'GrantConsent', orcidId: '0000-0001', permission: 'read' },
      initialState,
    );

    expect(result).toEqual({
      type: 'ConsentGranted',
      data: { orcidId: '0000-0001', permission: 'read' },
    });

    const nextState = decider.evolve(
      initialState,
      result as ConsentGrantedEvent,
    );

    // Command again with same permission should return empty array
    const idempotentResult = decider.decide(
      { type: 'GrantConsent', orcidId: '0000-0001', permission: 'read' },
      nextState,
    );

    expect(idempotentResult).toEqual([]);
  });
});
