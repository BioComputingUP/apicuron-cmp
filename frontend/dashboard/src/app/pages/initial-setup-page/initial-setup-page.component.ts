import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-initial-setup-page',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './initial-setup-page.component.html',
})
export class InitialSetupPageComponent {
  @ViewChild('setupForm') setupForm!: NgForm;

  constructor(private http: HttpClient, private router: Router) {}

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
    const payload = {
      username: this.setupForm.value.username,
      password: this.setupForm.value.password
    };
    this.http.post(`${environment.apiUrl}/admin-auth/setup`, payload).subscribe({
      next: () => {
        alert('Setup successful! Please log in.');
        this.router.navigate(['/login']);
      },
      error: (err) => alert('Setup failed')
    });
  }
}
