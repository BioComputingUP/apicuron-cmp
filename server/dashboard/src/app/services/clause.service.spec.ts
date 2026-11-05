import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ClauseService } from './clause.service';
import { environment } from '../../environments/environment';
import { Clause } from '../models/clause.model';

describe('ClauseService', () => {
  let service: ClauseService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ClauseService],
    });
    service = TestBed.inject(ClauseService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created and start with empty state', () => {
    expect(service).toBeTruthy();
    expect(service.clauses()).toEqual([]);
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
  });

  it('should load clauses and update state', async () => {
    const mockClauses: Clause[] = [
      { identifier: 'c1', name: 'Clause 1', description: 'Desc 1', isDeleted: false },
    ];

    const loadPromise = service.loadClauses();
    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${environment.apiUrl}/clauses`);
    expect(req.request.method).toBe('GET');
    req.flush(mockClauses);

    await loadPromise;

    expect(service.clauses()).toEqual(mockClauses);
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
  });

  it('should handle error when loading clauses', async () => {
    const loadPromise = service.loadClauses();

    const req = httpMock.expectOne(`${environment.apiUrl}/clauses`);
    req.flush('Error loading', { status: 500, statusText: 'Server Error' });

    await loadPromise;

    expect(service.clauses()).toEqual([]);
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeTruthy();
  });
});
