import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { Reflector } from '@nestjs/core';
import {
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from './auth.types';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let authService: AuthService;
  let reflector: Reflector;

  const mockAuthService = {
    verifyToken: jest.fn(),
  };

  const mockReflector = {
    getAllAndOverride: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthGuard,
        { provide: AuthService, useValue: mockAuthService },
        { provide: Reflector, useValue: mockReflector },
      ],
    }).compile();

    guard = module.get<AuthGuard>(AuthGuard);
    authService = module.get<AuthService>(AuthService);
    reflector = module.get<Reflector>(Reflector);
  });

  const createMockContext = (authHeader?: string): ExecutionContext => {
    const request = {
      headers: {
        authorization: authHeader,
      },
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  };

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should throw UnauthorizedException if auth header is missing', async () => {
    const context = createMockContext();
    mockReflector.getAllAndOverride.mockReturnValue(undefined);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException if token type is not Bearer', async () => {
    const context = createMockContext('Basic dGVzdDp0ZXN0');
    mockReflector.getAllAndOverride.mockReturnValue(undefined);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should allow access if token is valid and no roles are required', async () => {
    const context = createMockContext('Bearer valid-token');
    mockReflector.getAllAndOverride.mockReturnValue(undefined);
    mockAuthService.verifyToken.mockResolvedValue({
      sub: '123',
      role: UserRole.OrcidUser,
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
    const request = context.switchToHttp().getRequest();
    expect(request.user).toEqual({ sub: '123', role: UserRole.OrcidUser });
  });

  it('should allow access if token is valid and matches required roles', async () => {
    const context = createMockContext('Bearer valid-token');
    mockReflector.getAllAndOverride.mockReturnValue([UserRole.Admin]);
    mockAuthService.verifyToken.mockResolvedValue({
      sub: '123',
      role: UserRole.Admin,
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should throw ForbiddenException if token is valid but role does not match', async () => {
    const context = createMockContext('Bearer valid-token');
    mockReflector.getAllAndOverride.mockReturnValue([UserRole.Admin]);
    mockAuthService.verifyToken.mockResolvedValue({
      sub: '123',
      role: UserRole.OrcidUser,
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should throw UnauthorizedException if token verification fails', async () => {
    const context = createMockContext('Bearer invalid-token');
    mockReflector.getAllAndOverride.mockReturnValue(undefined);
    mockAuthService.verifyToken.mockRejectedValue(new Error('Invalid token'));

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
