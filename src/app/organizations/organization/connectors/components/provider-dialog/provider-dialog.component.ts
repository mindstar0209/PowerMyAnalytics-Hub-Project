import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Select, Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { AddProviderAccount } from '@store/providers/providers.actions';
import { Observable } from 'rxjs';
import { map, takeUntil, tap } from 'rxjs/operators';
import { OrganizationModel, OrganizationModelConnection } from '../../../../../../../shared/types/organization';
import {
  ConnectorProvider,
  ConnectorProviderModel,
  ProviderType
} from '../../../../../../../shared/types/connector-provider';

interface DialogData {
  type: ProviderType;
}

@Component({
  selector: 'app-provider-dialog',
  templateUrl: './provider-dialog.component.html',
  styleUrls: ['./provider-dialog.component.scss']
})
export class ProviderDialogComponent extends BaseComponent implements OnInit {

  provider$: Observable<ConnectorProviderModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  connections$: Observable<OrganizationModelConnection[]>;

  connectionsTable: MatTableDataSource<OrganizationModelConnection>;

  constructor(@Inject(MAT_DIALOG_DATA) private data: DialogData,
              private dialogRef: MatDialogRef<ProviderDialogComponent>,
              private store: Store) {
    super();
  }

  ngOnInit() {
    this.provider$ = this.store.select<ConnectorProviderModel>(state => state.connectorsProviders.entities[this.data.type]);

    this.connections$ = this.organization$.pipe(
      map(organization => organization.connections.filter(c => c.type === this.data.type))
    );

    // Set up connections table
    this.connections$.pipe(
      tap(connections => this.connectionsTable = new MatTableDataSource<OrganizationModelConnection>(connections)),
      tap(connections => console.log(connections)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  async addAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new AddProviderAccount(this.data.type, organizationId));
  }

  close() {
    return this.dialogRef.close();
  }
}
