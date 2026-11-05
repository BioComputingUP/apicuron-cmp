import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UserRole, JwtPayload } from './auth.types';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockJwtService = {
    signAsync: jest.fn().mockResolvedValue('test-token'),
    verifyAsync: jest.fn().mockResolvedValue({
      sub: 'user-123',
      role: UserRole.Admin,
      username: 'admin',
    }),
  };

  const mockConfigService = {
    getOrThrow: jest.fn().mockReturnValue('test-secret'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateToken', () => {
    it('should call jwtService.signAsync with the payload', async () => {
      const payload: JwtPayload = {
        sub: 'user-123',
        role: UserRole.Admin,
        username: 'admin',
      };
      const token = await service.generateToken(payload);
      expect(token).toBe('test-token');
      expect(jwtService.signAsync).toHaveBeenCalledWith(payload);
    });
  });

  describe('verifyToken', () => {
    it('should call jwtService.verifyAsync with correct secret', async () => {
      const payload = await service.verifyToken('test-token');
      expect(payload).toEqual({
        sub: 'user-123',
        role: UserRole.Admin,
        username: 'admin',
      });
      expect(configService.getOrThrow).toHaveBeenCalledWith('JWT_SECRET');
      expect(jwtService.verifyAsync).toHaveBeenCalledWith('test-token', {
        secret: 'test-secret',
      });
    });
  });
});
