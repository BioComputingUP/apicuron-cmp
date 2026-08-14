import { UpcasterChain, Upcaster } from './upcaster';
import { RecordedEvent } from '../events/domain-event';

describe('Event Schema Upcasting', () => {
  it('should transform V1 event into V2 event schema via UpcasterChain', () => {
    const v1ToV2Upcaster: Upcaster<
      'UserCreatedV1',
      'UserCreatedV2',
      { name: string },
      { fullName: string; role: string }
    > = {
      eventType: 'UserCreatedV1',
      upcast: (evt) => ({
        ...evt,
        type: 'UserCreatedV2',
        data: {
          fullName: evt.data.name,
          role: 'user',
        },
      }),
    };

    const chain = new UpcasterChain();
    chain.register(v1ToV2Upcaster);

    const oldEvt: RecordedEvent<'UserCreatedV1', { name: string }> = {
      type: 'UserCreatedV1',
      data: { name: 'Alice' },
      streamId: 'user-1',
      revision: 0n,
      created: new Date(),
    };

    const upcasted = chain.upcast(oldEvt);
    expect(upcasted.type).toBe('UserCreatedV2');
    expect(upcasted.data).toEqual({ fullName: 'Alice', role: 'user' });
  });
});
