import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiCompatService } from './api-compat.service';
import { ConfigService } from './config.service';

describe('ApiCompatService', () => {
  let httpMock: HttpTestingController;
  let config: ConfigService;
  let service: ApiCompatService;
  let warn: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ConfigService, ApiCompatService]
    });
    httpMock = TestBed.inject(HttpTestingController);
    config = TestBed.inject(ConfigService);
    service = TestBed.inject(ApiCompatService);
    warn = spyOn(console, 'warn');
  });

  afterEach(() => httpMock.verify());

  // Each test uses its own URL: results are cached per API URL for the page.
  it('stays quiet when the API version is in range', () => {
    config.patchConfiguration({ apiUrl: 'http://compat-ok.test/api/' });
    service.check();
    httpMock
      .expectOne('http://compat-ok.test/api/version')
      .flush({ version: '1.4.0', apiVersion: '1.2.0' });
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns when the API version is out of range', () => {
    config.patchConfiguration({ apiUrl: 'http://compat-old.test/api' });
    service.check();
    httpMock
      .expectOne('http://compat-old.test/api/version')
      .flush({ version: '9.0.0', apiVersion: '9.0.0' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.calls.mostRecent().args[0]).toContain('9.0.0');
  });

  it('warns when the backend has no version endpoint', () => {
    config.patchConfiguration({ apiUrl: 'http://compat-missing.test/api/' });
    service.check();
    httpMock
      .expectOne('http://compat-missing.test/api/version')
      .flush('Not found', { status: 404, statusText: 'Not Found' });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('checks each backend only once per page', () => {
    config.patchConfiguration({ apiUrl: 'http://compat-once.test/api/' });
    service.check();
    service.check();
    httpMock
      .expectOne('http://compat-once.test/api/version')
      .flush({ version: '1.0.0', apiVersion: '1.0.0' });
    TestBed.inject(ApiCompatService).check();
    httpMock.expectNone('http://compat-once.test/api/version');
  });
});
