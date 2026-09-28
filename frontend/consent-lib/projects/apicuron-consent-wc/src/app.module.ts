import {
  NgModule,
  DoBootstrap,
  ApplicationRef,
  Component,
  ViewEncapsulation,
  Injector,
} from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import {
  ApicuronConsentModule,
  ApicuronConsentComponent,
  OrcidConsentGatherComponent,
  AConsentProviders,
  ApicuronConsentService,
} from '../../apicuron-consent/src/public-api';
import { createCustomElement } from '@angular/elements';
import { CommonModule } from '@angular/common';
import { WIDGET_SELECTOR, GATHER_WIDGET_SELECTOR } from './constants';

declare global {
  interface Window {
    AConsentService: ApicuronConsentService;
  }
}

@NgModule({
  imports: [BrowserModule, CommonModule, ApicuronConsentModule],
  // declarations: [WrapperComponent],
  exports: [],
})
export class AppModule implements DoBootstrap {
  constructor(private injector: Injector) {}

  ngDoBootstrap(appRef: ApplicationRef): void {
    console.log('Defining custom elements', WIDGET_SELECTOR, GATHER_WIDGET_SELECTOR);
    if (!customElements.get(WIDGET_SELECTOR)) {
      customElements.define(
        WIDGET_SELECTOR,
        createCustomElement(ApicuronConsentComponent, {
          injector: appRef.injector,
        })
      );
    }

    if (!customElements.get(GATHER_WIDGET_SELECTOR)) {
      customElements.define(
        GATHER_WIDGET_SELECTOR,
        createCustomElement(OrcidConsentGatherComponent, {
          injector: appRef.injector,
        })
      );
    }

    const consentService: ApicuronConsentService = appRef.injector.get(
      ApicuronConsentService
    );
    window.AConsentService = consentService;
  }
}
