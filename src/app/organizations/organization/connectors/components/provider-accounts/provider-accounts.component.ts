import { Component, Input } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { ConnectorProvider } from '../../../../../../../shared/types/connector-provider';
import {OrganizationModelConnection} from '../../../../../../../shared/types/organization';

@Component({
  selector: 'app-provider-accounts',
  templateUrl: './provider-accounts.component.html',
  styleUrls: ['./provider-accounts.component.scss']
})
export class ProviderAccountsComponent  {

  @Input() provider: ConnectorProvider;
  @Input() dataSource: MatTableDataSource<OrganizationModelConnection>; // TODO Create an Account interface

  displayedColumns: string[] = ['accounts', 'createdAt', 'actions'];

  constructor() {
  }

}
