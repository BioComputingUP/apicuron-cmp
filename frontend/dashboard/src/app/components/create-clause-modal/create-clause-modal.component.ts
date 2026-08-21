import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-create-clause-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './create-clause-modal.component.html'
})
export class CreateClauseModalComponent {
  dialogRef = inject(DialogRef);
  private fb = inject(FormBuilder);
  
  form = this.fb.group({
    identifier: ['', [Validators.required, Validators.pattern(/^[a-z0-9-_]+$/)]],
    name: ['', Validators.required],
    description: ['', Validators.required]
  });

  onSubmit() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }
}
