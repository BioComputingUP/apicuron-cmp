import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { ClauseService } from '../../services/clause.service';
import { Clause } from '../../models/clause.model';
import { ClauseCardComponent } from '../../components/clause-card/clause-card.component';
import { DialogModule, Dialog } from '@angular/cdk/dialog';
import { CreateClauseModalComponent } from '../../components/create-clause-modal/create-clause-modal.component';
import { DeleteClauseModalComponent } from '../../components/delete-clause-modal/delete-clause-modal.component';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-clauses',
  standalone: true,
  imports: [ClauseCardComponent, DialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './clauses.component.html',
})
export class ClausesComponent implements OnInit {
  protected clauseService = inject(ClauseService);
  private dialog = inject(Dialog);

  ngOnInit() {
    this.clauseService.loadClauses();
  }

  async openCreateModal() {
    const dialogRef = this.dialog.open<{ identifier: string; name: string; description: string }>(
      CreateClauseModalComponent,
      {
        width: '400px',
        hasBackdrop: true,
        backdropClass: 'bg-black/50',
      },
    );

    const result = await firstValueFrom(dialogRef.closed);
    if (result) {
      try {
        await this.clauseService.createClause(result);
      } catch (err) {
        console.error('Failed to create clause', err);
      }
    }
  }

  async openEditModal(clause: Clause) {
    const dialogRef = this.dialog.open<{ name: string; description: string }>(
      CreateClauseModalComponent,
      {
        width: '400px',
        hasBackdrop: true,
        backdropClass: 'bg-black/50',
        data: clause,
      },
    );

    const result = await firstValueFrom(dialogRef.closed);
    if (result) {
      try {
        await this.clauseService.updateClause(clause.identifier, {
          name: result.name,
          description: result.description,
        });
      } catch (err) {
        console.error('Failed to update clause', err);
      }
    }
  }

  async openDeleteModal(clause: Clause) {
    const dialogRef = this.dialog.open(DeleteClauseModalComponent, {
      width: '400px',
      hasBackdrop: true,
      backdropClass: 'bg-black/50',
      data: clause,
    });

    const confirmed = await firstValueFrom(dialogRef.closed);
    if (confirmed) {
      try {
        await this.clauseService.deleteClause(clause.identifier);
      } catch (err) {
        console.error('Failed to delete clause', err);
      }
    }
  }
}
