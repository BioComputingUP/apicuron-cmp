import { Component, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-initial-setup-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './initial-setup-page.component.html',
})
export class InitialSetupPageComponent {
  @ViewChild('setupForm') setupForm!: NgForm;

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  get passwordsMismatch(): boolean {
    if (!this.setupForm?.value) return false;
    const { password, confirmPassword } = this.setupForm.value;
    return !!password && !!confirmPassword && password !== confirmPassword;
  }

  get isFormInvalid(): boolean {
    return !this.setupForm?.valid || this.passwordsMismatch;
  }

  onSubmit() {
    if (this.isFormInvalid) return;
    const { username, password } = this.setupForm.value;
    this.authService.setup(username, password).subscribe({
      next: () => {
        alert('Setup successful! Please log in.');
        this.router.navigate(['/login']);
      },
      error: () => alert('Setup failed'),
    });
  }
}
