import { Test, TestingModule } from '@nestjs/testing';
import { ClauseManagerController } from './clause-manager.controller';
import { ClauseModel } from './models/clause.model';
import {
  DBClient,
  DatabaseConnectionToken,
} from '../database/database.providers';
import { InternalServerErrorException } from '@nestjs/common';
import { GetClausesQueryDto } from './dtos/clause.dto';
import { AuthService } from '../auth/auth.service';

describe('ClauseManagerController', () => {
  let controller: ClauseManagerController;
  let dbClient: Partial<DBClient>;
  let clauseModel: Partial<ClauseModel>;
  let mockQuery: any;

  beforeEach(async () => {
    mockQuery = {
      where: jest.fn().mockResolvedValue([
        {
          identifier: 'clause-1',
          name: 'Clause 1',
          description: 'Description 1',
          is_deleted: false,
          version: 1n,
          updatedOn: null,
        },
      ]),
      then: function (resolve: any, reject: any) {
        if (this.shouldReject) {
          return reject(new Error('DB Error'));
        }
        resolve([
          {
            identifier: 'clause-1',
            name: 'Clause 1',
            description: 'Description 1',
            is_deleted: false,
            version: 1n,
            updatedOn: null,
          },
        ]);
      },
    };

    dbClient = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue(mockQuery),
      }),
    };

    clauseModel = {
      create: jest.fn().mockResolvedValue(undefined),
      modify: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClauseManagerController],
      providers: [
        { provide: ClauseModel, useValue: clauseModel },
        { provide: DatabaseConnectionToken, useValue: dbClient },
        { provide: AuthService, useValue: {} },
      ],
    }).compile();

    controller = module.get<ClauseManagerController>(ClauseManagerController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getClauses', () => {
    it('should return a list of active clauses by default', async () => {
      const dto = new GetClausesQueryDto();
      dto.includeDeleted = false;
      const result = await controller.getClauses(dto);
      expect(result).toEqual([
        {
          identifier: 'clause-1',
          name: 'Clause 1',
          description: 'Description 1',
          isDeleted: false,
        },
      ]);
      expect(mockQuery.where).toHaveBeenCalled();
    });

    it('should return all clauses when includeDeleted is true', async () => {
      const dto = new GetClausesQueryDto();
      dto.includeDeleted = true;
      const result = await controller.getClauses(dto);
      expect(result).toEqual([
        {
          identifier: 'clause-1',
          name: 'Clause 1',
          description: 'Description 1',
          isDeleted: false,
        },
      ]);
      // no filter: drizzle ignores where(undefined)
      expect(mockQuery.where).toHaveBeenCalledWith(undefined);
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockQuery.where.mockRejectedValueOnce(new Error('DB Error'));
      const dto = new GetClausesQueryDto();
      await expect(controller.getClauses(dto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
