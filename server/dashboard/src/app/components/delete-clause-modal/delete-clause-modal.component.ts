import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Clause } from '../../models/clause.model';

@Component({
  selector: 'app-delete-clause-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './delete-clause-modal.component.html',
})
export class DeleteClauseModalComponent {
  dialogRef = inject(DialogRef);
  data = inject(DIALOG_DATA) as Clause;
}
