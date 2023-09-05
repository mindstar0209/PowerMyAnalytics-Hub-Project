import {Component, OnInit} from '@angular/core';

@Component({
  selector: 'app-integrations',
  templateUrl: './integrations.component.html',
  styleUrls: ['./integrations.component.scss'],
})
export class IntegrationsComponent {
  links = ['google-looker-studio', 'google-analytics', 'google-sheets', 'excel', 'sql', 'api', 'explorer'];

  constructor() {}
}
