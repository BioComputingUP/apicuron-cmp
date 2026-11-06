import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApicuronConsentModule, ConfigInput, ConsentDecisionEvent } from 'apicuron-consent';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, ApicuronConsentModule],
  selector: 'app-gather-example',
  template: `
    <div class="card bg-base-100 shadow-xl dark:bg-base-300">
      <div class="card-body">
        <div class="flex flex-row items-center justify-between mb-2">
          <h2 class="card-title text-base-content dark:text-base-content">
            <i class="fas fa-id-badge text-primary dark:text-primary-content"></i>
            ORCID Consent Gather Widget
          </h2>
          <div class="badge badge-accent">OAuth + Decision API</div>
        </div>

        <p class="text-xs text-gray-500 mb-4">
          Connects via ORCID OAuth popup, fetches user decision from CMP backend, and reports
          explicit grant / revoke actions.
        </p>

        <!-- Live Controls -->
        <div class="flex flex-wrap items-center gap-4 mb-4 text-xs">
          <label class="flex items-center gap-2 text-nowrap">
            <span>Clause ID:</span>
            <input
              type="text"
              class="input input-bordered input-xs"
              [(ngModel)]="clauseIdentifier"
              (change)="updateConfig()"
            />
          </label>

          <label class="flex items-center gap-2 text-nowrap">
            <span>API URL:</span>
            <input
              type="text"
              class="input input-bordered input-xs"
              [(ngModel)]="apiUrl"
              (change)="updateConfig()"
            />
          </label>

          <label class="flex items-center gap-2">
            <input
              type="checkbox"
              class="checkbox checkbox-xs"
              [(ngModel)]="isDarkMode"
              (change)="updateConfig()"
            />
            <span>Dark Mode</span>
          </label>

          <label class="flex items-center gap-2 text-nowrap">
            <span>Terms of use URL:</span>
            <input
              type="text"
              class="input input-bordered input-xs"
              [(ngModel)]="tosUrl"
              (change)="updateConfig()"
            />
          </label>

          <label class="flex items-center gap-2 text-nowrap">
            <span>Privacy Policy URL:</span>
            <input
              type="text"
              class="input input-bordered input-xs"
              [(ngModel)]="privacyPolicyUrl"
              (change)="updateConfig()"
            />
          </label>
        </div>

        <!-- Rendered Component Under Test -->
        <div
          class="bg-base-200 p-6 rounded-lg border-2 border-dashed border-base-300 flex items-center justify-center dark:bg-base-200 dark:border-base-100 mb-4"
        >
          <ac-consent-gather
            [config]="widgetConfig"
            (onConsentEvent)="onConsentEvent($event)"
          ></ac-consent-gather>
        </div>

        <!-- Event Hook Activity Log -->
        <div class="mt-2">
          <div class="flex items-center justify-between mb-1">
            <span class="text-xs font-semibold text-gray-500">Host Application Event Log:</span>
            <button
              *ngIf="eventLogs.length > 0"
              class="btn btn-ghost btn-xs text-xs"
              (click)="eventLogs = []"
            >
              Clear Log
            </button>
          </div>
          <div
            class="bg-gray-900 text-emerald-400 font-mono text-xs p-3 rounded-lg max-h-36 overflow-y-auto space-y-1"
          >
            <div *ngIf="eventLogs.length === 0" class="text-gray-500 italic">
              No events fired yet. Perform an action in the widget above to see frontend hooks in
              action.
            </div>
            <div *ngFor="let log of eventLogs">
              <span class="text-gray-400">[{{ log.time }}]</span>
              <span
                class="font-bold ml-1"
                [ngClass]="{
                  'text-green-400': log.type === 'GRANT',
                  'text-rose-400': log.type === 'REVOKE',
                  'text-yellow-400': log.type === 'CHANGE'
                }"
              >
                {{ log.type }}:
              </span>
              <span>{{ log.detail }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class GatherExampleComponent {
  clauseIdentifier = 'accept-email-share';
  apiUrl = 'http://localhost:3000/api/';
  tosUrl = 'https://www.ebi.ac.uk/about/terms-of-use/';
  privacyPolicyUrl = 'https://apicuron.org/docs/developer-guide/privacy';
  isDarkMode = false;

  eventLogs: Array<{ time: string; type: string; detail: string }> = [];

  widgetConfig: ConfigInput = {
    apiUrl: this.apiUrl,
    clause_identifier: this.clauseIdentifier,
    tosUrl: this.tosUrl,
    privacyPolicyUrl: this.privacyPolicyUrl,
    darkMode: this.isDarkMode
  };

  updateConfig(): void {
    this.widgetConfig = {
      apiUrl: this.apiUrl,
      clause_identifier: this.clauseIdentifier,
      tosUrl: 'https://www.ebi.ac.uk/about/terms-of-use/',
      privacyPolicyUrl: 'https://apicuron.org/docs/developer-guide/privacy',
      darkMode: this.isDarkMode
    };
  }

  onConsentEvent(event: ConsentDecisionEvent): void {
    this.eventLogs.push({
      time: new Date().toLocaleTimeString(),
      type: event.status == 'granted' ? 'GRANT' : 'REVOKE',
      detail: `Decision changed: status=${event.status} (ORCID: ${event.orcid})`
    });
  }
}
