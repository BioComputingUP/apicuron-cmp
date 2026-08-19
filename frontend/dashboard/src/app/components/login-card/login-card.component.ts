import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login-card',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login-card.component.html',
})
export class LoginCardComponent {
  isLoading = signal(false);

  constructor(private http: HttpClient, private router: Router) {}

  onSubmit(form: NgForm) {
    if (form.invalid) return;
    this.isLoading.set(true);
    this.http.post<{access_token: string}>(`${environment.apiUrl}/admin-auth/login`, form.value).subscribe({
      next: (res) => {
        localStorage.setItem('access_token', res.access_token);
        this.router.navigate(['/dashboard']);
        this.isLoading.set(false);
      },
      error: (err) => {
        alert('Login failed');
        this.isLoading.set(false);
      }
    });
  }
}
