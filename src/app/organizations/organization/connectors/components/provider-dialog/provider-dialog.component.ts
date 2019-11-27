import {Component, Inject, OnInit} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {Provider, ProviderType} from '../../../../../../../shared/types/provider';
import {AddProviderAccount} from '@store/providers/providers.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel, OrganizationModelConnection} from '../../../../../../../shared/types/organization';
import {map, takeUntil, tap} from 'rxjs/operators';
import {MatTableDataSource} from '@angular/material/table';
import {BaseComponent} from '@shared/components/base/base.component';

interface DialogData {
  type: ProviderType;
}

@Component({
  selector: 'app-provider-dialog',
  templateUrl: './provider-dialog.component.html',
  styleUrls: ['./provider-dialog.component.scss']
})
export class ProviderDialogComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  provider$: Observable<Provider>;
  connections$: Observable<OrganizationModelConnection[]>;

  connectionsTable: MatTableDataSource<OrganizationModelConnection>;

  constructor(@Inject(MAT_DIALOG_DATA) private data: DialogData,
              private dialogRef: MatDialogRef<ProviderDialogComponent>,
              private store: Store) {
    super();
  }

  ngOnInit() {
    this.provider$ = this.store.select<Provider>(state => state.providers.entities[this.data.type]);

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
    this.store.dispatch(new AddProviderAccount(this.data.type, organizationId))
  }

  close() {
    return this.dialogRef.close();
  }
}
