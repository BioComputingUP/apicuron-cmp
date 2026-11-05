import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeleteClauseModalComponent } from './delete-clause-modal.component';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Clause } from '../../models/clause.model';
import { vi } from 'vitest';

describe('DeleteClauseModalComponent', () => {
  let component: DeleteClauseModalComponent;
  let fixture: ComponentFixture<DeleteClauseModalComponent>;
  let dialogRefMock: any;
  const mockClause: Clause = {
    identifier: 'slug',
    name: 'Name',
    description: 'Desc',
    isDeleted: false,
  };

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [DeleteClauseModalComponent],
      providers: [
        { provide: DialogRef, useValue: dialogRefMock },
        { provide: DIALOG_DATA, useValue: mockClause },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DeleteClauseModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should display details of clause to delete', () => {
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Name');
    expect(text).toContain('slug');
  });

  it('should close with value on response', () => {
    component.dialogRef.close(true);
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });
});
