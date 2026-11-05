import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateClauseModalComponent } from './create-clause-modal.component';
import { DialogRef } from '@angular/cdk/dialog';
import { ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';

describe('CreateClauseModalComponent', () => {
  let component: CreateClauseModalComponent;
  let fixture: ComponentFixture<CreateClauseModalComponent>;
  let dialogRefMock: any;

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CreateClauseModalComponent, ReactiveFormsModule],
      providers: [{ provide: DialogRef, useValue: dialogRefMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateClauseModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should validate form and block submission when invalid', () => {
    expect(component.form.valid).toBe(false);
    component.onSubmit();
    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('should validate identifier format correctly', () => {
    const control = component.form.get('identifier');
    control?.setValue('Invalid Identifier');
    expect(control?.valid).toBe(false);

    control?.setValue('valid-slug-123');
    expect(control?.valid).toBe(true);
  });

  it('should close dialog with values when form is valid', () => {
    component.form.setValue({
      identifier: 'valid-slug',
      name: 'Valid Name',
      description: 'Valid Desc',
    });
    expect(component.form.valid).toBe(true);
    component.onSubmit();
    expect(dialogRefMock.close).toHaveBeenCalledWith({
      identifier: 'valid-slug',
      name: 'Valid Name',
      description: 'Valid Desc',
    });
  });
});

describe('CreateClauseModalComponent (edit mode)', () => {
  it('pre-fills the form, locks the identifier and returns the raw value', async () => {
    const { DIALOG_DATA } = await import('@angular/cdk/dialog');
    const close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [CreateClauseModalComponent],
      providers: [
        { provide: DialogRef, useValue: { close } },
        {
          provide: DIALOG_DATA,
          useValue: { identifier: 'share', name: 'Share', description: 'd', isDeleted: false },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CreateClauseModalComponent);
    const component = fixture.componentInstance;
    expect(component.isEdit).toBe(true);
    expect(component.form.controls.identifier.disabled).toBe(true);
    component.form.controls.name.setValue('Share v2');
    component.onSubmit();
    expect(close).toHaveBeenCalledWith({ identifier: 'share', name: 'Share v2', description: 'd' });
  });
});
