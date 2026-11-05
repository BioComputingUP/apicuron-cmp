import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoginCardComponent } from './login-card.component';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { vi } from 'vitest';

describe('LoginCardComponent', () => {
  let component: LoginCardComponent;
  let fixture: ComponentFixture<LoginCardComponent>;
  let authServiceMock: any;
  let routerMock: any;

  beforeEach(async () => {
    authServiceMock = { login: vi.fn() };
    routerMock = { navigate: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [LoginCardComponent, FormsModule, HttpClientTestingModule],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should navigate to dashboard on successful login', () => {
    authServiceMock.login.mockReturnValue(of({ access_token: 'fake-token' }));

    component.onSubmit({
      invalid: false,
      value: { username: 'test', password: 'password' },
    } as any);

    expect(authServiceMock.login).toHaveBeenCalledWith({ username: 'test', password: 'password' });
    expect(routerMock.navigate).toHaveBeenCalledWith(['/dashboard']);
    expect(component.isLoading()).toBe(false);
  });

  it('should handle login error', () => {
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    authServiceMock.login.mockReturnValue(throwError(() => new Error('Login failed')));

    component.onSubmit({
      invalid: false,
      value: { username: 'test', password: 'password' },
    } as any);

    expect(authServiceMock.login).toHaveBeenCalled();
    expect(window.alert).toHaveBeenCalledWith('Login failed');
    expect(component.isLoading()).toBe(false);
  });

  it('should not login if form is invalid', () => {
    component.onSubmit({ invalid: true } as any);
    expect(authServiceMock.login).not.toHaveBeenCalled();
  });
});
