import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ConfigService } from '../../services/config.service';
import { BehaviorSubject, Observable } from 'rxjs';
import { ApicuronConsentService } from '../../apicuron-consent.service';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'ac-consent-checkbox',
  templateUrl: './checkbox-consent-state.component.html',
  styleUrls: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxConsentStateComponent {
  privacyPolicyUrl$: Observable<string>;
  tosUrl$: Observable<string>;
  darkMode$ = new BehaviorSubject<boolean>(false);
  customId = `consent-checkbox-${Math.floor(Math.random() * 10000)}`;
  primaryColor$ = new BehaviorSubject<string>('rgb(77 25 77)');

  controlForm: FormControl<boolean>;
  constructor(
    protected config: ConfigService,
    protected consentService: ApicuronConsentService,
  ) {
    this.controlForm = this.consentService.consentGiven$;
    this.privacyPolicyUrl$ = this.config.get('privacyPolicyUrl');
    this.tosUrl$ = this.config.get('tosUrl');
  }
  @Input() set darkMode(value: boolean) {
    this.darkMode$.next(value);
  }

  @Input('value') set consentGiven(value: boolean) {
    this.controlForm.setValue(value);
  }

  @Input('primary-color') set primaryColor(value: string) {
    this.primaryColor$.next(value);
  }
}
