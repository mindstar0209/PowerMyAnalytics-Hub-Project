import { Component, OnInit } from '@angular/core';
import {Select} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../shared/models/organization.model';
import {ProvidersState} from '@store/providers/providers.state';
import {Provider} from '../../../../../shared/interfaces/provider.interface';

@Component({
  selector: 'app-connectors',
  templateUrl: './connectors.component.html',
  styleUrls: ['./connectors.component.scss']
})
export class ConnectorsComponent implements OnInit {

  @Select(state => state.providers.entities) providers$: Observable<Provider[]>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;


  constructor() { }

  ngOnInit() {
  }

}
