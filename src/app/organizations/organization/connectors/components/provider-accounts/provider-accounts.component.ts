import { AfterViewInit, Component, Input, ViewChild } from '@angular/core';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConnectorProvider } from '../../../../../../../shared/types/connector-provider';
import {
  OrganizationModelConnection,
  PublicOrganizationConnectionData
} from '../../../../../../../shared/types/organization';
import { PublicUserData } from '../../../../../../../shared/types/user';

@Component({
  selector: 'app-provider-accounts',
  templateUrl: './provider-accounts.component.html',
  styleUrls: ['./provider-accounts.component.scss']
})
export class ProviderAccountsComponent implements AfterViewInit {

  dataSource: MatTableDataSource<OrganizationModelConnection>;
  displayedColumns: string[] = ['connections', 'createdAt', 'actions'];

  @ViewChild(MatSort, {static: false}) sort;
  @Input() provider: ConnectorProvider;

  @Input()
  set connections(value: OrganizationModelConnection[]) {
    this.dataSource = new MatTableDataSource<OrganizationModelConnection>(value);
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
  }

  /**
   * TODO docs
   * @param connection PublicOrganizationConnectionData
   * @param sortHeaderId string
   */
  private getSortingDataAccessor(connection: OrganizationModelConnection, sortHeaderId: string) {
    return sortHeaderId === 'connections'
      ? connection.data.displayName
      : connection[sortHeaderId];
  }

}
