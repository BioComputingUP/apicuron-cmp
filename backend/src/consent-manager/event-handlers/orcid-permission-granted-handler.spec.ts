import { OrcidPermissionGrantedHandler } from './orcid-permission-granted.handler';
import { RecordedEvent } from '@biocomputingup/nestjs-kurrent';

describe('OrcidPermissionGrantedHandler Projection', () => {
  let handler: OrcidPermissionGrantedHandler;
  let mockDbClient: any;

  beforeEach(() => {
    mockDbClient = {
      query: {
        userConsents: {
          findFirst: jest.fn(),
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

    const recorded: RecordedEvent = {
      type: 'OrcidConsentGrantedV1',
      data: {
        orcidId: '0000-0002-1825-0097',
        permission: {
          identifier: 'read',
          name: 'Read',
          description: 'Read access',
        },
        timestamp: new Date(),
      },
      streamId: 'usersconsent-0000-0002-1825-0097',
      revision: 0n,
      created: new Date(),
    };

    await handler.handle(recorded);

    expect(mockDbClient.transaction).toHaveBeenCalled();
  });
});
