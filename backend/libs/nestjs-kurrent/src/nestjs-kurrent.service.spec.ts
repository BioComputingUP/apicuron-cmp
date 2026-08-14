import { Test, TestingModule } from '@nestjs/testing';
import { NestjsKurrentService } from './nestjs-kurrent.service';
import { KurrentDBClientToken } from './nestjs-kurrent.providers';

describe('NestjsKurrentService', () => {
  let service: NestjsKurrentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NestjsKurrentService,
        {
          provide: KurrentDBClientToken,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<NestjsKurrentService>(NestjsKurrentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
