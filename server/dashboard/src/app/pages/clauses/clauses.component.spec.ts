import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClausesComponent } from './clauses.component';
import { ClauseService } from '../../services/clause.service';
import { Dialog } from '@angular/cdk/dialog';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { vi } from 'vitest';

describe('ClausesComponent', () => {
  let component: ClausesComponent;
  let fixture: ComponentFixture<ClausesComponent>;
  let clauseServiceMock: any;
  let dialogMock: any;

  beforeEach(async () => {
    clauseServiceMock = {
      clauses: signal([]),
      loading: signal(false),
      error: signal(null),
      loadClauses: vi.fn().mockResolvedValue(undefined),
      createClause: vi.fn().mockResolvedValue(undefined),
      deleteClause: vi.fn().mockResolvedValue(undefined),
    };

    dialogMock = {
      open: vi.fn().mockReturnValue({ closed: of(null) }),
    };

    await TestBed.configureTestingModule({
      imports: [ClausesComponent],
      providers: [
        { provide: ClauseService, useValue: clauseServiceMock },
        { provide: Dialog, useValue: dialogMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClausesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load clauses on init', () => {
    expect(component).toBeTruthy();
    expect(clauseServiceMock.loadClauses).toHaveBeenCalled();
  });
});
