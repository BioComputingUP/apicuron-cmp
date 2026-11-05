import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { Clause } from '../../models/clause.model';

@Component({
  selector: 'app-clause-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white shadow rounded-lg p-6 border border-gray-200">
      <h3 class="text-lg font-bold text-gray-900">{{ clause().name }}</h3>
      <p class="text-sm text-gray-500 font-mono mb-2">{{ clause().identifier }}</p>
      <p class="text-gray-700 mb-4">{{ clause().description }}</p>
      <div class="flex justify-end gap-2">
        <button
          (click)="edit.emit(clause())"
          class="text-blue-700 hover:text-blue-900 font-medium text-sm px-3 py-1 bg-blue-50 hover:bg-blue-100 rounded"
        >
          Edit
        </button>
        <button
          (click)="onDelete()"
          class="text-red-600 hover:text-red-800 font-medium text-sm px-3 py-1 bg-red-50 hover:bg-red-100 rounded"
        >
          Delete
        </button>
      </div>
    </div>
  `,
})
export class ClauseCardComponent {
  clause = input.required<Clause>();
  delete = output<Clause>();
  edit = output<Clause>();

  onDelete() {
    this.delete.emit(this.clause());
  }
}
