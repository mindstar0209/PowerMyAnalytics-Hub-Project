import {Component, Input, OnInit} from '@angular/core';
import { ConnectorProviderModel} from '../../../../../shared/types/connector-provider';
import {ConnectorModel} from '../../../../../shared/types/connector/connector-provider.model';

@Component({
  selector: 'app-provider-card',
  templateUrl: './provider-card.component.html',
  styleUrls: ['./provider-card.component.scss']
})
export class ProviderCardComponent implements OnInit {

  @Input() provider: ConnectorProviderModel | ConnectorModel;
  @Input() counter: any = {};

  constructor() { }

  ngOnInit() {
  }

}
