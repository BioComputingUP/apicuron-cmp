import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';
import { firstValueFrom } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { ConsentDecisionRow, ConsentResponse } from '../../models/consent.model';
import { ConsentDecisionsTableComponent } from '../../components/consent-decisions-table/consent-decisions-table.component';

@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [ConsentDecisionsTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-overview.component.html'
})
export class DashboardOverviewComponent implements OnInit {
  private authService = inject(AuthService);
  private http = inject(HttpClient);
  
  username = signal<string>('Admin');
  decisions = signal<ConsentDecisionRow[]>([]);
  loading = signal<boolean>(true);

  async ngOnInit() {
    this.extractUsername();
    await this.fetchConsents();
  }

  private extractUsername() {
    const token = this.authService.getToken();
    if (token) {
      try {
        const payload = jwtDecode<any>(token);
        if (payload && payload.username) {
          this.username.set(payload.username);
        }
      } catch (e) {
        console.error('Failed to parse JWT with jwt-decode', e);
      }
    }
  }

  private async fetchConsents() {
    try {
      this.loading.set(true);
      const response = await firstValueFrom(
        this.http.get<ConsentResponse>(`${environment.apiUrl}/consent`)
      );
      
      const rows: ConsentDecisionRow[] = [];
      if (response?.data) {
        for (const userEntry of response.data) {
          const orcid = userEntry.user?.orcid || 'Unknown';
          for (const decision of userEntry.decisions) {
            rows.push({
              orcid,
              clauseName: decision.clause?.title || decision.clause?.identifier || 'Unknown',
              status: decision.status,
              date: new Date(decision.timestamp)
            });
          }
        }
      }
      
      // Sort by date descending
      this.decisions.set(rows.sort((a, b) => b.date.getTime() - a.date.getTime()));
    } catch (e) {
      console.error('Failed to fetch consents', e);
    } finally {
      this.loading.set(false);
    }
  }
}
