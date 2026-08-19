import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should login and set token', () => {
    const mockResponse = { access_token: 'fake-token' };
    
    service.login({ username: 'test', password: 'password' }).subscribe(res => {
      expect(res).toEqual(mockResponse);
      expect(localStorage.getItem('access_token')).toBe('fake-token');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/admin-auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);
  });

  it('should clear token on logout', () => {
    localStorage.setItem('access_token', 'fake-token');
    service.logout();
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('should check if logged in', () => {
    expect(service.isLoggedIn()).toBe(false);
    localStorage.setItem('access_token', 'fake-token');
    expect(service.isLoggedIn()).toBe(true);
  });
});
