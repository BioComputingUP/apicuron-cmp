import { EventContext, toKurrentJsonEvent } from './index';

describe('EventContext & Tracing Metadata', () => {
  it('should auto-populate correlationId and causationId when EventContext is active', () => {
    EventContext.run(
      { correlationId: 'corr-999', causationId: 'cmd-888' },
      () => {
        const evt = toKurrentJsonEvent({
          type: 'TestEvent',
          data: { value: 42 },
        });

        expect(evt.type).toBe('TestEvent');
        expect(evt.metadata).toMatchObject({
          correlationId: 'corr-999',
          causationId: 'cmd-888',
        });
        expect(evt.metadata).toHaveProperty('timestamp');
      },
    );
  });

  it('should fall back gracefully when no EventContext is active', () => {
    const evt = toKurrentJsonEvent({
      type: 'TestEvent',
      data: { value: 10 },
    });

    expect(evt.type).toBe('TestEvent');
    expect(evt.metadata).toHaveProperty('timestamp');
    expect((evt.metadata as any).correlationId).toBeUndefined();
  });
});
