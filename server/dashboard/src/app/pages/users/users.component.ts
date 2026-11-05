import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, NgClass } from '@angular/common';
import { ConsentService } from '../../services/consent.service';

/** Per-contributor view of consent decisions (lookup by ORCID iD). */
@Component({
  selector: 'app-users',
  standalone: true,
  imports: [DatePipe, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="px-4 py-6 sm:px-0">
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-semibold text-gray-900">Users</h2>
        <span class="text-sm text-gray-500"
          >{{ consent.users().length }} contributors with decisions</span
        >
      </div>

      <input
        type="search"
        placeholder="Search by ORCID iD, e.g. 0000-0002-1825-0097"
        aria-label="Search by ORCID iD"
        class="mb-6 block w-full rounded-md border border-gray-300 shadow-sm p-2 text-sm outline-none focus:border-blue-500"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
      />

      @if (consent.loading()) {
        <p class="text-gray-500 text-sm">Loading…</p>
      } @else if (consent.error()) {
        <div class="p-3 bg-red-50 text-red-700 rounded border border-red-200 text-sm">
          {{ consent.error() }}
        </div>
      } @else {
        <div class="space-y-4">
          @for (user of filtered(); track user.orcid) {
            <div class="bg-white shadow rounded-lg border border-gray-200">
              <div class="px-4 py-3 border-b border-gray-100 flex justify-between items-center">
                <a
                  class="font-mono font-medium text-blue-700 hover:underline"
                  [href]="'https://orcid.org/' + user.orcid"
                  target="_blank"
                  rel="noopener"
                  >{{ user.orcid }}</a
                >
                @if (user.lastActivity) {
                  <span class="text-xs text-gray-500"
                    >Last activity {{ user.lastActivity | date: 'medium' }}</span
                  >
                }
              </div>
              <ul class="divide-y divide-gray-100">
                @for (d of user.decisions; track d.clauseIdentifier) {
                  <li class="px-4 py-2 flex justify-between items-center text-sm">
                    <span>
                      <span class="font-medium text-gray-900">{{ d.clauseName }}</span>
                      <span class="ml-2 font-mono text-xs text-gray-500">{{
                        d.clauseIdentifier
                      }}</span>
                    </span>
                    <span class="flex items-center gap-3">
                      <span class="text-xs text-gray-500">{{ d.date | date: 'medium' }}</span>
                      <span
                        class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full"
                        [ngClass]="
                          d.status === 'Granted'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        "
                        >{{ d.status }}</span
                      >
                    </span>
                  </li>
                }
              </ul>
            </div>
          } @empty {
            <div
              class="text-center py-12 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
            >
              @if (query()) {
                No contributor matches “{{ query() }}”.
              } @else {
                No consent decisions yet.
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class UsersComponent implements OnInit {
  protected consent = inject(ConsentService);
  readonly query = signal('');

  readonly filtered = computed(() => {
    const q = this.query().trim().toUpperCase();
    const users = this.consent.users();
    return q ? users.filter((u) => u.orcid.toUpperCase().includes(q)) : users;
  });

  ngOnInit() {
    void this.consent.load();
  }
}
