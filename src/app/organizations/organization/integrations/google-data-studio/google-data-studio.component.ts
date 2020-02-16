import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel, PublicOrganizationConnectionData} from '../../../../../../shared/types/organization';
import {map} from 'rxjs/operators';

export interface ConnectorUsage {
  account: PublicOrganizationConnectionData,
  provider: string;
  connector: string;
  lastUsed: Date;
  usageKey: string;
}

@Component({
  selector: 'app-google-data-studio',
  templateUrl: './google-data-studio.component.html',
  styleUrls: ['./google-data-studio.component.scss']
})
export class GoogleDataStudioComponent extends BaseComponent implements OnInit {

  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  usage$: Observable<ConnectorUsage[]>;

  constructor() {
    super();
  }

  ngOnInit(): void {
    this.usage$ = this.organization$.pipe(
      map(organization => {
        const connections: ConnectorUsage[] = [];
        console.log(organization);
        Array.from(organization.connections.values()).forEach(connection => {
          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {
              connections.push({
                account: connection.data,
                provider: connection.type,
                connector,
                lastUsed: new Date(date),
                usageKey: k
              })
            })
          });
        });

        return connections;
      })
    )
  }

}
