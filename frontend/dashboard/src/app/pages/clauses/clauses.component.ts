import { Component } from '@angular/core';

@Component({
  selector: 'app-clauses',
  standalone: true,
  template: `
    <div class="px-4 py-6 sm:px-0">
      <h2 class="text-2xl font-semibold text-gray-900 mb-4">Clauses</h2>
      <div class="border-4 border-dashed border-gray-200 rounded-lg h-96 flex items-center justify-center text-gray-500">
        Clauses content goes here
      </div>
    </div>
  `
})
export class ClausesComponent {}
