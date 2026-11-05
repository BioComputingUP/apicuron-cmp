import { Test, TestingModule } from '@nestjs/testing';
import { AdminAuthService } from './admin-auth.service';
import { DatabaseConnectionToken } from '../database/database.providers';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../auth/auth.types';

jest.mock('bcrypt');

describe('AdminAuthService', () => {
  let service: AdminAuthService;
  let dbMock: any;
  let authServiceMock: any;

  beforeEach(async () => {
    jest.clearAllMocks();
    dbMock = {
      select: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      returning: jest.fn(),
    };

    authServiceMock = {
      generateToken: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAuthService,
        { provide: DatabaseConnectionToken, useValue: dbMock },
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compile();

    service = module.get<AdminAuthService>(AdminAuthService);
  });

  describe('needsSetup', () => {
    it('should return true if no admins exist', async () => {
      dbMock.limit.mockResolvedValueOnce([]);
      const result = await service.needsSetup();
      expect(result).toEqual({ needsSetup: true });
    });

    it('should return false if admins exist', async () => {
      dbMock.limit.mockResolvedValueOnce([{ id: 1 }]);
      const result = await service.needsSetup();
      expect(result).toEqual({ needsSetup: false });
    });
  });

  describe('setup', () => {
    it('should throw ConflictException if admin exists', async () => {
      dbMock.limit.mockResolvedValueOnce([{ id: 1 }]);
      await expect(service.setup('admin', 'password')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should hash password and create admin', async () => {
      dbMock.limit.mockResolvedValueOnce([]); // No existing admins
      (bcrypt.hash as jest.Mock).mockResolvedValueOnce('hashed' as never);
      dbMock.returning.mockResolvedValueOnce([{ id: 1, username: 'admin' }]);

      const result = await service.setup('admin', 'password');

      expect(bcrypt.hash).toHaveBeenCalledWith('password', 10);
      expect(result).toEqual({ id: 1, username: 'admin' });
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException if admin not found', async () => {
      dbMock.limit.mockResolvedValueOnce([]);
      await expect(service.login('admin', 'password')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if password incorrect', async () => {
      dbMock.limit.mockResolvedValueOnce([
        { id: 1, username: 'admin', password: 'hashed' },
      ]);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false as never);

      await expect(service.login('admin', 'wrong')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(bcrypt.compare).toHaveBeenCalledWith('wrong', 'hashed');
    });

    it('should return token if credentials are valid', async () => {
      dbMock.limit.mockResolvedValueOnce([
        { id: 1, username: 'admin', password: 'hashed' },
      ]);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(true as never);
      authServiceMock.generateToken.mockResolvedValueOnce('token');

      const result = await service.login('admin', 'password');

      expect(result).toEqual({ access_token: 'token' });
      expect(authServiceMock.generateToken).toHaveBeenCalledWith({
        sub: '1',
        role: UserRole.Admin,
        username: 'admin',
      });
    });
  });
});
