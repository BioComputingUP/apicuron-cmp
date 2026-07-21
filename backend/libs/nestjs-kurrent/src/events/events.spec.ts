import { defineEvent, toKurrentJsonEvent, toRecordedEvent } from './index';
import { ResolvedEvent, JSONEventType } from '@kurrent/kurrentdb-client';

describe('Event Type & Instance Management', () => {
  const PermissionGranted = defineEvent<
    'PermissionGranted',
    { orcidId: string; permission: string }
  >('PermissionGranted');

  it('should define typed event with factory method and type check guards', () => {
    expect(PermissionGranted.type).toBe('PermissionGranted');

    const domainEvt = PermissionGranted.create({
      orcidId: '0000-0001',
      permission: 'read',
    });
    expect(domainEvt.type).toBe('PermissionGranted');
    expect(domainEvt.data).toEqual({
      orcidId: '0000-0001',
      permission: 'read',
    });

    expect(PermissionGranted.is(domainEvt)).toBe(true);
    expect(PermissionGranted.isRecorded(domainEvt)).toBe(false);
  });

  it('should convert DomainEvent to KurrentDB JSON event format', () => {
    const domainEvt = PermissionGranted.create(
      { orcidId: '0000-0001', permission: 'read' },
      { correlationId: 'corr-123' },
    );

    const jsonEvt = toKurrentJsonEvent(domainEvt);
    expect(jsonEvt.type).toBe('PermissionGranted');
    expect(jsonEvt.data).toEqual({ orcidId: '0000-0001', permission: 'read' });
    expect(jsonEvt.metadata).toMatchObject({ correlationId: 'corr-123' });
    expect(jsonEvt.metadata).toHaveProperty('timestamp');
  });

  it('should convert ResolvedEvent from KurrentDB to RecordedEvent', () => {
    const mockResolvedEvent: ResolvedEvent<JSONEventType> = {
      event: {
        id: 'evt-1',
        type: 'PermissionGranted',
        data: { orcidId: '0000-0001', permission: 'read' },
        metadata: { correlationId: 'corr-123' },
        streamId: 'usersconsent-0000-0001',
        revision: 5n,
        created: 1600000000000000n, // BigInt microseconds
        isJson: true,
      },
      commitPosition: 100n,
    } as any;

    const recorded = toRecordedEvent(mockResolvedEvent);
    expect(recorded).not.toBeNull();
    expect(recorded?.type).toBe('PermissionGranted');
    expect(recorded?.data).toEqual({
      orcidId: '0000-0001',
      permission: 'read',
    });
    expect(recorded?.revision).toBe(5n);
    expect(recorded?.streamId).toBe('usersconsent-0000-0001');
    expect(recorded?.position).toBe(100n);
    expect(recorded?.metadata).toEqual({ correlationId: 'corr-123' });

    if (recorded) {
      expect(PermissionGranted.isRecorded(recorded)).toBe(true);
    }
  });
});
