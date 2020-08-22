import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel, PublicOrganizationConnectionData} from '../../../../../shared/types/organization';
import {map} from 'rxjs/operators';


export interface ConnectorUsage {
  organizationId: string;
  accountId: string;
  account: PublicOrganizationConnectionData;
  provider: string;
  connector: string;
  lastUsed: Date;
  usageKey: string;
  usageName: string | null;
}

@Component({
  selector: 'app-usage',
  templateUrl: './usage.component.html',
  styleUrls: ['./usage.component.scss']
})
export class UsageComponent extends BaseComponent implements OnInit {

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
          organization.connections.forEach((connection, accountId) => {
            Object.entries(connection.usage).forEach(([connector, usage]) => {
              Object.entries(usage).forEach(([k, date]) => {
                connections.push({
                  organizationId: organization.id,
                  accountId,
                  account: connection.data,
                  provider: connection.type,
                  connector,
                  lastUsed: new Date(date),
                  usageKey: k,
                  usageName: connection.usageNames && connector in connection.usageNames ? connection.usageNames[connector][k] : null
                });
              });
            });
          });

          return connections;
        }
      )
    );
  }
}
