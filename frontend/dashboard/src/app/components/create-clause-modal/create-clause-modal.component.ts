import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Clause } from '../../models/clause.model';

/** Must match the backend's clause identifier rule. */
export const CLAUSE_IDENTIFIER_PATTERN = /^[a-z0-9-]+$/;

/**
 * Create a clause, or edit the name/description of an existing one when the
 * dialog is opened with a clause as data (the identifier is immutable).
 */
@Component({
  selector: 'app-create-clause-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './create-clause-modal.component.html',
})
export class CreateClauseModalComponent {
  dialogRef = inject(DialogRef);
  private fb = inject(FormBuilder);
  readonly existing = inject<Clause | null>(DIALOG_DATA, { optional: true }) ?? null;
  readonly isEdit = !!this.existing;

  form = this.fb.group({
    identifier: [
      { value: this.existing?.identifier ?? '', disabled: this.isEdit },
      [Validators.required, Validators.pattern(CLAUSE_IDENTIFIER_PATTERN)],
    ],
    name: [this.existing?.name ?? '', Validators.required],
    description: [this.existing?.description ?? '', Validators.required],
  });

  onSubmit() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.getRawValue());
    }
  }
}
