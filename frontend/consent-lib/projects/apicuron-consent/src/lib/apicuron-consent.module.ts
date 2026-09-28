import { NgModule } from '@angular/core';
import { OrcidInputComponent } from './components/orcid-input/orcid-input.component';
import { ApicuronConsentComponent } from './apicuron-consent.component';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CheckboxConsentStateComponent } from './components/checkbox-consent-state/checkbox-consent-state.component';
import { OrcidConsentGatherComponent } from './components/orcid-consent-gather/orcid-consent-gather.component';
import { AConsentProviders } from './apicuron-consent.component';

@NgModule({
  declarations: [
    OrcidInputComponent,
    CheckboxConsentStateComponent,
    ApicuronConsentComponent,
    OrcidConsentGatherComponent,
  ],
  imports: [CommonModule, ReactiveFormsModule, FormsModule, HttpClientModule],
  providers: [...AConsentProviders],
  exports: [
    ApicuronConsentComponent,
    OrcidConsentGatherComponent,
    OrcidInputComponent,
    CheckboxConsentStateComponent,
  ],
})
export class ApicuronConsentModule {}

