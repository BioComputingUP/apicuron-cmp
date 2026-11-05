import { Component, signal, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-card',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login-card.component.html',
})
export class LoginCardComponent {
  isLoading = signal(false);
  private authService = inject(AuthService);
  private router = inject(Router);

  onSubmit(form: NgForm) {
    if (form.invalid) return;
    this.isLoading.set(true);
    this.authService.login(form.value).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
        this.isLoading.set(false);
      },
      error: () => {
        alert('Login failed');
        this.isLoading.set(false);
      },
    });
  }
}
