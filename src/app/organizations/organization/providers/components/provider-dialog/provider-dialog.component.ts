import {Component, Inject, OnInit} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {AddProviderAccount, RemoveProviderAccount} from '@store/providers/providers.actions';
import {Observable} from 'rxjs';
import {filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {OrganizationModel, OrganizationModelConnection} from '../../../../../../../shared/types/organization';
import {ConnectorProviderModel, ProviderType} from '../../../../../../../shared/types/connector-provider';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';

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
  connections$: Observable<OrganizationModelConnection[]>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(@Inject(MAT_DIALOG_DATA) private data: DialogData,
              private dialogRef: MatDialogRef<ProviderDialogComponent>,
              private store: Store) {
    super();
  }

  ngOnInit() {
    this.provider$ = this.store.select<ConnectorProviderModel>(state => state.connectorsProviders.entities[this.data.type]);

    this.connections$ = this.organization$.pipe(
      map(organization => Array.from(organization.connections.values())),
      map(connections => connections.filter(c => c.type === this.data.type))
    );
  }

  async addAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new AddProviderAccount(this.data.type, organizationId));
  }


  close() {
    return this.dialogRef.close();
  }
}
