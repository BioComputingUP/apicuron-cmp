import { UserGrantedConsentEvent } from 'src/permission-manager/models/permission.event';
import { OrcidPermissionGrantedHandler } from './orcid-permission-granted.handler';
import { RecordedEvent, RecordedEventOf } from '@biocomputingup/nestjs-kurrent';

describe('OrcidPermissionGrantedHandler Projection', () => {
  let handler: OrcidPermissionGrantedHandler;
  let mockDbClient: any;

  beforeEach(() => {
    mockDbClient = {
      query: {
        userConsents: {
          findFirst: jest.fn(),
        },
        systemPermissions: {
          findFirst: jest.fn().mockResolvedValue({
            identifier: 'read',
            name: 'Read',
            description: 'Read access',
          }),
        },
      },
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([{ id: 1 }]),
        }),
      }),
      transaction: jest.fn().mockImplementation(async (cb) => {
        await cb(mockDbClient);
      }),
    };

    handler = new OrcidPermissionGrantedHandler(mockDbClient);
  });

  it('should project new user consent record when user is not found', async () => {
    mockDbClient.query.userConsents.findFirst.mockResolvedValue(null);

    const recorded: RecordedEventOf<typeof UserGrantedConsentEvent> = {
      type: 'UserGrantedConsent',
      data: {
        orcidId: '0000-0002-1825-0097',
        timestamp: new Date().getTime(),
      },
      streamId: 'permission-read',
      revision: 0n,
      created: new Date(),
    };

    await handler.handle(recorded);

    expect(mockDbClient.transaction).toHaveBeenCalled();
  });
});
