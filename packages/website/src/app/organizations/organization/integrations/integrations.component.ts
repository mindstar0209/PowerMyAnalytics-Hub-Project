import {Component, OnInit} from '@angular/core';

@Component({
  selector: 'app-integrations',
  templateUrl: './integrations.component.html',
  styleUrls: ['./integrations.component.scss']
})
export class IntegrationsComponent implements OnInit {

  links = ['google-data-studio', 'google-analytics', 'google-sheets', 'excel', 'sql', 'api', 'explorer'];

  constructor() {
  }

  ngOnInit() {
  }

}
