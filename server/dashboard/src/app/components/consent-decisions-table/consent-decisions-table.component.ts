import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { CommonModule, DatePipe, NgClass } from '@angular/common';
import { ConsentDecisionRow } from '../../models/consent.model';

@Component({
  selector: 'app-consent-decisions-table',
  standalone: true,
  imports: [DatePipe, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './consent-decisions-table.component.html',
})
export class ConsentDecisionsTableComponent {
  loading = input<boolean>(false);
  decisions = input<ConsentDecisionRow[]>([]);
}
