import { Test, TestingModule } from '@nestjs/testing';
import { OrcidController } from './orcid.controller';
import { OrcidService } from './orcid.service';
import { type Request, type Response } from 'express';

describe('OrcidController', () => {
  let controller: OrcidController;

  const mockOrcidService = {
    search: jest.fn(),
    expandedSearch: jest.fn(),
    exchangeCode: jest.fn(),
    generateLocalToken: jest.fn(),
    verifyOrcidId: jest.fn(),
    getPublicOauthConfig: jest.fn().mockReturnValue({
      clientId: 'test-client',
      isSandbox: true,
      authorizeUrl: 'https://sandbox.orcid.org/oauth/authorize',
      callbackUrl: 'http://localhost:3000/orcid/oauth/callback',
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrcidController],
      providers: [{ provide: OrcidService, useValue: mockOrcidService }],
    }).compile();

    controller = module.get<OrcidController>(OrcidController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getOauthConfig', () => {
    it('should return public oauth config', () => {
      const mockReq = {
        protocol: 'http',
        get: jest.fn().mockReturnValue('localhost:3000'),
      } as unknown as Request;

      const result = controller.getOauthConfig(mockReq);
      expect(mockOrcidService.getPublicOauthConfig).toHaveBeenCalledWith(
        'http://localhost:3000',
      );
      expect(result.clientId).toBe('test-client');
    });
  });

  describe('oauthCallback', () => {
    it('should send html page with postMessage script', () => {
      const mockRes = {
        type: jest.fn().mockReturnThis(),
        send: jest.fn(),
      } as unknown as Response;

      controller.oauthCallback(mockRes);
      expect(mockRes.type).toHaveBeenCalledWith('html');
      expect(mockRes.send).toHaveBeenCalledWith(
        expect.stringContaining('ORCID_AUTH_CODE'),
      );
    });
  });
});
