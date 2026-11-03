import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole, type JwtPayload } from '../auth/auth.types';
import { ROLES_KEY } from '../auth/roles.decorator';
import { ClauseErrors } from '../clause-manager/clause-errors';
import type { ClauseModel } from '../clause-manager/models/clause.model';
import type { DBClient } from '../database';
import type { OrcidService } from '../orcid/orcid.service';
import { ConsentManagerController } from './consent-manager.controller';

const ORCID = '0000-0002-1825-0097';
const OTHER = '0000-0001-5109-3700';
const user = (sub: string, role: JwtPayload['role'] = UserRole.OrcidUser) =>
  ({ sub, role }) as JwtPayload;

describe('ConsentManagerController', () => {
  let controller: ConsentManagerController;
  let clauseModel: {
    grantUserConsent: jest.Mock;
    revokeUserConsent: jest.Mock;
  };
  let orcidService: { verifyOrcidId: jest.Mock };
  let db: {
    query: {
      userConsentDecisions: { findFirst: jest.Mock; findMany: jest.Mock };
      users: { findMany: jest.Mock };
    };
  };

  beforeEach(() => {
    clauseModel = {
      grantUserConsent: jest.fn().mockResolvedValue(undefined),
      revokeUserConsent: jest.fn().mockResolvedValue(undefined),
    };
    orcidService = { verifyOrcidId: jest.fn().mockResolvedValue(true) };
    db = {
      query: {
        userConsentDecisions: { findFirst: jest.fn(), findMany: jest.fn() },
        users: { findMany: jest.fn() },
      },
    };
    controller = new ConsentManagerController(
      clauseModel as unknown as ClauseModel,
      db as unknown as DBClient,
      orcidService as unknown as OrcidService,
    );
    controller.logger.error = jest.fn();
    controller.logger.debug = jest.fn();
  });

  describe('access rules (D2)', () => {
    const roles = (method: keyof ConsentManagerController) =>
      new Reflector().get<string[]>(
        ROLES_KEY,
        controller[method] as () => void,
      );

    it('restricts bulk reads to admins', () => {
      expect(roles('getAllUsersConsents')).toEqual([UserRole.Admin]);
      expect(roles('getUsersByClause')).toEqual([UserRole.Admin]);
    });

    it('restricts single-decision reads and writes to ORCID users', () => {
      expect(roles('getUserClauseDecisionStatus')).toEqual([
        UserRole.OrcidUser,
      ]);
      expect(roles('grantConsent')).toEqual([UserRole.OrcidUser]);
      expect(roles('revokeConsent')).toEqual([UserRole.OrcidUser]);
    });
  });

  describe('grant / revoke', () => {
    const body = { orcidId: ORCID, clauseIdentifier: 'share' };

    it('grants consent for the signed-in user', async () => {
      await expect(controller.grantConsent(body, user(ORCID))).resolves.toEqual(
        {
          success: true,
        },
      );
      expect(clauseModel.grantUserConsent).toHaveBeenCalledWith(
        'share',
        ORCID,
        expect.any(Number),
      );
    });

    it('revokes consent for the signed-in user', async () => {
      await controller.revokeConsent(body, user(ORCID));
      expect(clauseModel.revokeUserConsent).toHaveBeenCalledWith(
        'share',
        ORCID,
        expect.any(Number),
      );
    });

    it('forbids acting for another ORCID iD', async () => {
      await expect(
        controller.grantConsent(body, user(OTHER)),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(clauseModel.grantUserConsent).not.toHaveBeenCalled();
    });

    it('rejects ORCID iDs unknown to the registry', async () => {
      orcidService.verifyOrcidId.mockResolvedValue(false);
      await expect(
        controller.revokeConsent(body, user(ORCID)),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('maps domain errors to 4xx', async () => {
      clauseModel.grantUserConsent.mockRejectedValue(
        new Error(ClauseErrors.DoesNotExist),
      );
      await expect(
        controller.grantConsent(body, user(ORCID)),
      ).rejects.toBeInstanceOf(NotFoundException);
      clauseModel.grantUserConsent.mockRejectedValue(
        new Error(ClauseErrors.IsDeleted),
      );
      await expect(
        controller.grantConsent(body, user(ORCID)),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('getUserClauseDecisionStatus', () => {
    it('returns the caller’s own decision', async () => {
      const clause = { identifier: 'share', name: 'Share', description: 'd' };
      db.query.userConsentDecisions.findFirst.mockResolvedValue({
        user_orcidId: ORCID,
        clause,
        status: 1,
        timestamp: new Date(),
      });
      await expect(
        controller.getUserClauseDecisionStatus(
          { orcid: ORCID, clause_id: 'share' },
          user(ORCID),
        ),
      ).resolves.toEqual({ user: { orcid: ORCID }, clause, status: 1 });
    });

    it('forbids reading someone else’s decision', async () => {
      await expect(
        controller.getUserClauseDecisionStatus(
          { orcid: OTHER, clause_id: 'share' },
          user(ORCID),
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(db.query.userConsentDecisions.findFirst).not.toHaveBeenCalled();
    });

    it('returns 404 when no decision exists', async () => {
      db.query.userConsentDecisions.findFirst.mockResolvedValue(undefined);
      await expect(
        controller.getUserClauseDecisionStatus(
          { orcid: ORCID, clause_id: 'share' },
          user(ORCID),
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  it('lists all users with decisions (admin)', async () => {
    db.query.users.findMany.mockResolvedValue([
      {
        orcid_id: ORCID,
        userConsentDecisions: [
          {
            clause: { identifier: 'share' },
            status: 1,
            timestamp: new Date(0),
          },
        ],
      },
    ]);
    const res = await controller.getAllUsersConsents();
    expect(res.data).toHaveLength(1);
    expect(res.data[0].user.orcid).toBe(ORCID);
    expect(res.data[0].decisions[0].status).toBe(1);
  });
});
