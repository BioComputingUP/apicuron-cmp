import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { RecordedEventOf } from '@biocomputingup/nestjs-kurrent';
import { ConsentStatus } from '../../database/types';
import * as schema from '../../database/schema/schema';
import { ClauseEvents } from '../models/clause.event';
import { ClauseProjector } from './clause.projector';
import type { DBClient } from '../../database';

// 32-bit Mulberry32 seeded Pseudo-Random Number Generator
function createPRNG(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createRecordedEvent(
  type: string,
  data: Record<string, unknown>,
  revision: bigint,
  streamId = 'clause-spec',
): RecordedEventOf<ClauseEvents> {
  return {
    type,
    data,
    revision,
    streamId,
    created: new Date(),
  } as unknown as RecordedEventOf<ClauseEvents>;
}

describe('ClauseProjector (Fuzz & Edge-Case Event Handling)', () => {
  let client: ReturnType<typeof createClient>;
  let db: DBClient;
  let projector: ClauseProjector;

  beforeAll(async () => {
    client = createClient({ url: 'file::memory:?cache=shared' });
    db = drizzle({
      client,
      relations: schema.relations,
    });

    // Run migrations automatically from drizzle folder
    await migrate(db, { migrationsFolder: 'drizzle' });

    projector = new ClauseProjector(db);
  });

  beforeEach(async () => {
    await client.execute(`DELETE FROM userConsentDecisions`);
    await client.execute(`DELETE FROM clauses`);
    await client.execute(`DELETE FROM users`);
  });

  afterAll(() => {
    client.close();
  });

  describe('Deterministic Edge Cases', () => {
    const clauseId = 'clause-edge-1';
    const orcidId = '0000-0002-1825-0001';

    beforeEach(async () => {
      await projector.handle(
        createRecordedEvent(
          ClauseEvents.Created.type,
          {
            identifier: clauseId,
            name: 'Consent Clause',
            description: 'Test Description',
            adminId: 1,
            onTimestamp: Date.now(),
          },
          1n,
        ),
      );
    });

    it('should handle duplicate UserGrantedConsent events without throwing unique constraint error', async () => {
      await projector.handle(
        createRecordedEvent(
          ClauseEvents.UserGranted.type,
          { clause_id: clauseId, orcidId, timestamp: 1000 },
          2n,
        ),
      );

      // Duplicate grant event with newer revision & timestamp
      await expect(
        projector.handle(
          createRecordedEvent(
            ClauseEvents.UserGranted.type,
            { clause_id: clauseId, orcidId, timestamp: 2000 },
            3n,
          ),
        ),
      ).resolves.not.toThrow();

      const decision = await db.query.userConsentDecisions.findFirst({
        where: { clause_id: clauseId, user_orcidId: orcidId },
      });

      expect(decision).toBeDefined();
      expect(decision?.status).toBe(ConsentStatus.Granted);
      expect(decision?.timestamp).toEqual(new Date(2000));
      expect(decision?.revision).toEqual(3n);
    });

    it('should handle duplicate UserRevokedConsent events without prior grant', async () => {
      // First revoke (no prior grant exists)
      await expect(
        projector.handle(
          createRecordedEvent(
            ClauseEvents.UserRevoked.type,
            { clause_id: clauseId, orcidId, timestamp: 1000 },
            2n,
          ),
        ),
      ).resolves.not.toThrow();

      // Second revoke (should update existing decision rather than insert)
      await expect(
        projector.handle(
          createRecordedEvent(
            ClauseEvents.UserRevoked.type,
            { clause_id: clauseId, orcidId, timestamp: 2000 },
            3n,
          ),
        ),
      ).resolves.not.toThrow();

      const decision = await db.query.userConsentDecisions.findFirst({
        where: { clause_id: clauseId, user_orcidId: orcidId },
      });

      expect(decision).toBeDefined();
      expect(decision?.status).toBe(ConsentStatus.Revoked);
      expect(decision?.timestamp).toEqual(new Date(2000));
      expect(decision?.revision).toEqual(3n);
    });

    it('should handle alternating Grant and Revoke events smoothly', async () => {
      const sequence = [
        {
          type: ClauseEvents.UserGranted.type,
          status: ConsentStatus.Granted,
          ts: 1000,
          rev: 2n,
        },
        {
          type: ClauseEvents.UserRevoked.type,
          status: ConsentStatus.Revoked,
          ts: 2000,
          rev: 3n,
        },
        {
          type: ClauseEvents.UserGranted.type,
          status: ConsentStatus.Granted,
          ts: 3000,
          rev: 4n,
        },
        {
          type: ClauseEvents.UserRevoked.type,
          status: ConsentStatus.Revoked,
          ts: 4000,
          rev: 5n,
        },
      ];

      for (const step of sequence) {
        await projector.handle(
          createRecordedEvent(
            step.type,
            { clause_id: clauseId, orcidId, timestamp: step.ts },
            step.rev,
          ),
        );

        const current = await db.query.userConsentDecisions.findFirst({
          where: { clause_id: clauseId, user_orcidId: orcidId },
        });

        expect(current?.status).toBe(step.status);
        expect(current?.revision).toEqual(step.rev);
      }
    });
  });

  describe('Fuzzy Event Stream Processing', () => {
    const clausePool = ['clause-fz-1', 'clause-fz-2', 'clause-fz-3'];
    const userPool = [
      '0000-0002-1825-0010',
      '0000-0002-1825-0020',
      '0000-0002-1825-0030',
      '0000-0002-1825-0040',
    ];

    interface ExpectedState {
      status: number;
      timestamp: number;
      revision: bigint;
    }

    function generateFuzzyStream(
      seed: number,
      eventCount: number,
    ): {
      events: RecordedEventOf<ClauseEvents>[];
      expectedDecisions: Map<string, ExpectedState>;
    } {
      const random = createPRNG(seed);
      const events: RecordedEventOf<ClauseEvents>[] = [];
      const expectedDecisions = new Map<string, ExpectedState>();

      let revisionCounter = 1n;
      let timestampCounter = 1000000;

      // 1. Initial creation events for all clauses
      for (const clauseId of clausePool) {
        events.push(
          createRecordedEvent(
            ClauseEvents.Created.type,
            {
              identifier: clauseId,
              name: `Clause ${clauseId}`,
              description: `Description for ${clauseId}`,
              adminId: 1,
              onTimestamp: timestampCounter++,
            },
            revisionCounter++,
          ),
        );
      }

      // 2. Generate random sequence of consent / clause events
      for (let i = 0; i < eventCount; i++) {
        const clauseId = clausePool[Math.floor(random() * clausePool.length)];
        const orcidId = userPool[Math.floor(random() * userPool.length)];
        const currentTimestamp = timestampCounter++;
        const currentRevision = revisionCounter++;
        const decisionKey = `${clauseId}:${orcidId}`;

        // 70% chance of consent actions (grant/revoke) to stress-test the hotfix,
        // 30% chance of clause modifications
        const actionRoll = random();

        if (actionRoll < 0.4) {
          // UserGrantedConsent
          events.push(
            createRecordedEvent(
              ClauseEvents.UserGranted.type,
              { clause_id: clauseId, orcidId, timestamp: currentTimestamp },
              currentRevision,
            ),
          );
          expectedDecisions.set(decisionKey, {
            status: ConsentStatus.Granted,
            timestamp: currentTimestamp,
            revision: currentRevision,
          });
        } else if (actionRoll < 0.75) {
          // UserRevokedConsent
          events.push(
            createRecordedEvent(
              ClauseEvents.UserRevoked.type,
              { clause_id: clauseId, orcidId, timestamp: currentTimestamp },
              currentRevision,
            ),
          );
          expectedDecisions.set(decisionKey, {
            status: ConsentStatus.Revoked,
            timestamp: currentTimestamp,
            revision: currentRevision,
          });
        } else if (actionRoll < 0.9) {
          // ClauseModified
          events.push(
            createRecordedEvent(
              ClauseEvents.Modified.type,
              {
                identifier: clauseId,
                name: `Modified Clause ${clauseId}`,
                description: `Updated at ${currentTimestamp}`,
                adminId: 1,
                onTimestamp: currentTimestamp,
              },
              currentRevision,
            ),
          );
        } else {
          // ClauseDeleted
          events.push(
            createRecordedEvent(
              ClauseEvents.Deleted.type,
              {
                identifier: clauseId,
                adminId: 1,
                onTimestamp: currentTimestamp,
              },
              currentRevision,
            ),
          );
        }
      }

      return { events, expectedDecisions };
    }

    // Run fuzz testing across multiple fixed seeds for determinism
    const testSeeds = [42, 1337, 98765, 20260929];

    testSeeds.forEach((seed) => {
      it(`should process a fuzzy stream of 80 events without constraint errors (seed: ${seed})`, async () => {
        const { events, expectedDecisions } = generateFuzzyStream(seed, 80);

        try {
          for (const event of events) {
            await projector.handle(event);
          }
        } catch (error) {
          // Explicitly log the seed so failures are easily reproducible
          console.error(`Fuzz test failed at seed: ${seed}`, error);
          throw error;
        }

        // Verify final read model state matches expected decisions
        for (const [key, expected] of expectedDecisions.entries()) {
          const [clauseId, orcidId] = key.split(':');
          const row = await db.query.userConsentDecisions.findFirst({
            where: { clause_id: clauseId, user_orcidId: orcidId },
          });

          expect(row).toBeDefined();
          expect(row?.status).toBe(expected.status);
          expect(row?.timestamp).toEqual(new Date(expected.timestamp));
          expect(row?.revision).toEqual(expected.revision);
        }
      });
    });

    it('should generate and pass a dynamic random-seed fuzz stream', async () => {
      const dynamicSeed = Math.floor(Math.random() * 1000000);
      const { events, expectedDecisions } = generateFuzzyStream(
        dynamicSeed,
        100,
      );

      try {
        for (const event of events) {
          await projector.handle(event);
        }
      } catch (error) {
        console.error(
          `Dynamic fuzz test failed! Reproduce with seed: ${dynamicSeed}`,
          error,
        );
        throw error;
      }

      for (const [key, expected] of expectedDecisions.entries()) {
        const [clauseId, orcidId] = key.split(':');
        const row = await db.query.userConsentDecisions.findFirst({
          where: { clause_id: clauseId, user_orcidId: orcidId },
        });

        expect(row).toBeDefined();
        expect(row?.status).toBe(expected.status);
        expect(row?.timestamp).toEqual(new Date(expected.timestamp));
        expect(row?.revision).toEqual(expected.revision);
      }
    });
  });
});
