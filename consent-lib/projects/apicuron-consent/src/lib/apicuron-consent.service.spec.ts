import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ApicuronConsentService } from './apicuron-consent.service';
import { ConsentClientService } from './services/consent-client.service';
import { OrcidService } from './services/orcid.service';
import { ConfigService } from './services/config.service';

describe('ApicuronConsentService', () => {
  let service: ApicuronConsentService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        ApicuronConsentService,
        ConsentClientService,
        OrcidService,
        ConfigService,
      ],
    });
    service = TestBed.inject(ApicuronConsentService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
