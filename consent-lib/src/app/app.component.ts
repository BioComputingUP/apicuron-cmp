import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ApicuronConsentModule } from 'apicuron-consent';
import { BaseExampleComponent } from './examples/base.component';
import { GatherExampleComponent } from './examples/gather-example.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ApicuronConsentModule,
    BaseExampleComponent,
    GatherExampleComponent,
  ],
  encapsulation: ViewEncapsulation.None,
  providers: [],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  title = 'consent-widget';
}
