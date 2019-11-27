import { Component, Input, OnInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { ConnectorProvider } from '../../../../../../../shared/types/connector-provider';

@Component({
  selector: 'app-provider-accounts',
  templateUrl: './provider-accounts.component.html',
  styleUrls: ['./provider-accounts.component.scss']
})
export class ProviderAccountsComponent implements OnInit {

  @Input() provider: ConnectorProvider;

  displayedColumns: string[] = ['accounts', 'connectedAt', 'expiresAt', 'actions'];
  dataSource: MatTableDataSource<any>; // TODO Amit - Create an Account interface

  constructor() {
  }

  ngOnInit() {
    this.fetchAccounts();
  }

  /**
   * TODO docs
   * TODO Amit - change it to the real data.
   */
  private fetchAccounts() {
    this.dataSource = new MatTableDataSource([
      {
        connectedAt: new Date(),
        expiresAt: new Date(Date.now() + Date.now()),
        userData: {
          displayName: 'Eliya Cohen',
          photoURL: 'http://localhost:4200/assets/images/providers/mailchimp/mailchimp.png',
          email: 'co.eliya2@gmail.com'
        }
      }
    ]);
  }

}
