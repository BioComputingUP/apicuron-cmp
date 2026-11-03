import { Component, OnInit, inject, ChangeDetectionStrategy, computed } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ConsentService } from '../../services/consent.service';
import { ConsentDecisionsTableComponent } from '../../components/consent-decisions-table/consent-decisions-table.component';

@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [ConsentDecisionsTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-overview.component.html',
})
export class DashboardOverviewComponent implements OnInit {
  private authService = inject(AuthService);
  protected consent = inject(ConsentService);

  readonly username = computed(() => this.authService.currentUser()?.username ?? 'Admin');

  ngOnInit() {
    void this.consent.load();
  }
}
