import { Component, Input, OnInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { Provider } from '../../../../../../../shared/types/provider';
import {OrganizationModelConnection} from '../../../../../../../shared/types/organization';

@Component({
  selector: 'app-provider-accounts',
  templateUrl: './provider-accounts.component.html',
  styleUrls: ['./provider-accounts.component.scss']
})
export class ProviderAccountsComponent  {

  @Input() provider: Provider;
  @Input() dataSource: MatTableDataSource<OrganizationModelConnection>; // TODO Create an Account interface

  displayedColumns: string[] = ['accounts', 'createdAt', 'actions'];

  constructor() {
  }

}
