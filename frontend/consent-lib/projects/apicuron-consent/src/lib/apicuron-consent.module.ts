import { NgModule } from '@angular/core';
import { OrcidInputComponent } from './components/orcid-input/orcid-input.component';
import { ApicuronConsentComponent } from './apicuron-consent.component';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CheckboxConsentStateComponent } from './components/checkbox-consent-state/checkbox-consent-state.component';
import { AConsentProviders } from './apicuron-consent.component';

@NgModule({
  declarations: [
    OrcidInputComponent,
    CheckboxConsentStateComponent,
    ApicuronConsentComponent,
  ],
  imports: [CommonModule, ReactiveFormsModule, FormsModule, HttpClientModule],
  providers: [...AConsentProviders],
  exports: [
    ApicuronConsentComponent,
    OrcidInputComponent,
    CheckboxConsentStateComponent,
  ],
})
export class ApicuronConsentModule {}
