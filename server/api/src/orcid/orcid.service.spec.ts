import { Test, TestingModule } from '@nestjs/testing';
import { OrcidService } from './orcid.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../auth/auth.types';
import { UnauthorizedException } from '@nestjs/common';

describe('OrcidService', () => {
  let service: OrcidService;

  const mockHttpService = {
    axiosRef: {
      get: jest.fn(),
      post: jest.fn(),
    },
  };

  const mockConfigService = {
    getOrThrow: jest.fn().mockImplementation((key: string) => {
      if (key === 'ORCID_API_URL') return 'https://pub.sandbox.orcid.org/v3.0/';
      throw new Error(`Missing key ${key}`);
    }),
    get: jest.fn().mockImplementation((key: string) => {
      if (key === 'ORCID_CLIENT_ID') return 'client-123';
      if (key === 'ORCID_CLIENT_SECRET') return 'secret-123';
      if (key === 'ORCID_REDIRECT_URI') return 'http://localhost/callback';
      if (key === 'ORCID_SANDBOX') return 'true';
      return null;
    }),
  };

  const mockAuthService = {
    generateToken: jest.fn().mockResolvedValue('local-token'),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrcidService,
        { provide: HttpService, useValue: mockHttpService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compile();

    service = module.get<OrcidService>(OrcidService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('exchangeCode', () => {
    it('should successfully exchange authorization code', async () => {
      mockHttpService.axiosRef.post.mockResolvedValueOnce({
        data: {
          access_token: 'orcid-token',
          orcid: '0000-0002-1825-0097',
          name: 'Sofia Hernandez',
        },
      });

      const result = await service.exchangeCode('auth-code');

      expect(result).toEqual({
        access_token: 'orcid-token',
        orcid: '0000-0002-1825-0097',
        name: 'Sofia Hernandez',
      });
      expect(mockHttpService.axiosRef.post).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if token request fails', async () => {
      mockHttpService.axiosRef.post.mockRejectedValueOnce({
        response: { data: { error: 'invalid_grant' } },
      });

      await expect(service.exchangeCode('invalid-code')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('generateLocalToken', () => {
    it('should call authService.generateToken with role OrcidUser', async () => {
      const token = await service.generateLocalToken(
        '0000-0002-1825-0097',
        'Sofia Hernandez',
      );

      expect(token).toBe('local-token');
      expect(mockAuthService.generateToken).toHaveBeenCalledWith({
        sub: '0000-0002-1825-0097',
        role: UserRole.OrcidUser,
        name: 'Sofia Hernandez',
      });
    });
  });

  describe('verifyOrcidId', () => {
    it('should return false for checksum-invalid ORCID ID', async () => {
      const result = await service.verifyOrcidId('0000-0002-1825-0000');
      expect(result).toBe(false);
    });

    it('should return true if ORCID exists on registry', async () => {
      mockHttpService.axiosRef.get.mockResolvedValueOnce({
        data: { some: 'profile' },
      });

      const result = await service.verifyOrcidId('0000-0002-1825-0097');

      expect(result).toBe(true);
      expect(mockHttpService.axiosRef.get).toHaveBeenCalledWith(
        'https://sandbox.orcid.org/0000-0002-1825-0097',
        expect.any(Object),
      );
    });

    it('should return false if ORCID does not exist on registry', async () => {
      mockHttpService.axiosRef.get.mockRejectedValueOnce(new Error('404'));

      const result = await service.verifyOrcidId('0000-0002-1825-0097');

      expect(result).toBe(false);
    });
  });

  describe('getPublicOauthConfig', () => {
    it('should return public oauth config', () => {
      const config = service.getPublicOauthConfig('http://localhost:3000');
      expect(config).toEqual({
        clientId: 'client-123',
        isSandbox: true,
        authorizeUrl: 'https://sandbox.orcid.org/oauth/authorize',
        callbackUrl: 'http://localhost/callback',
      });
    });
  });
});
