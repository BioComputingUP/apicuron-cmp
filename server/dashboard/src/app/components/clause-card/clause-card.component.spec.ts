import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClauseCardComponent } from './clause-card.component';
import { Clause } from '../../models/clause.model';

describe('ClauseCardComponent', () => {
  let component: ClauseCardComponent;
  let fixture: ComponentFixture<ClauseCardComponent>;
  const mockClause: Clause = {
    identifier: 'mock-id',
    name: 'Mock Clause',
    description: 'Mock Desc',
    isDeleted: false,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClauseCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ClauseCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('clause', mockClause);
    fixture.detectChanges();
  });

  it('should render inputs and emit delete output', () => {
    expect(fixture.nativeElement.textContent).toContain('Mock Clause');
    expect(fixture.nativeElement.textContent).toContain('mock-id');

    let emittedClause: Clause | undefined;
    component.delete.subscribe((c) => (emittedClause = c));

    component.onDelete();
    expect(emittedClause).toEqual(mockClause);
  });
});
