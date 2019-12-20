import {Component, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {UserModel} from '../../../../../../shared/types/user';
import {environment} from '@environments/environment';

interface APIEndpoint {
  type: 'GET' | 'POST';
  url: string;
  title: string;
}

@Component({
  selector: 'app-api',
  templateUrl: './api.component.html',
  styleUrls: ['./api.component.scss']
})
export class ApiComponent implements OnInit {

  @Select(state => state.auth.user) userState$: Observable<UserModel>;

  apiUrl = environment.apiEndpoint;
  endpoints: APIEndpoint[] = [
    {
      type: 'GET',
      url: this.apiUrl + '/http-providers/',
      title: 'List Available 3rd Party Providers',
    }, {
      type: 'GET',
      url: this.apiUrl + '/http-connectors/',
      title: 'List Available 3rd Party Connectors',
    }, {
      type: 'GET',
      url: this.apiUrl + '/http-organizations/',
      title: 'List Organizations',
    }, {
      type: 'GET',
      url: this.apiUrl + '/http-organizations/{organizationId}/accounts/{providerType}',
      title: 'List Organization\'s Accounts of a Provider'
    }, {
      type: 'GET',
      url: this.apiUrl + '/connectors-{providerType}-fields',
      title: 'List Client Credentials Fields for a Provider'
    }, {
      type: 'GET',
      url: this.apiUrl + '/connectors-{providerType}-config/?organizationId={organizationId}&accountId={accountId}',
      title: 'List of config fields for a given account in an organization'
    }
  ];


  constructor() {
  }

  ngOnInit() {
  }

}
