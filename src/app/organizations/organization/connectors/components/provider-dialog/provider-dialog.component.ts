import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Store } from '@ngxs/store';
import { AddProviderAccount } from '@store/providers/providers.actions';
import { Observable } from 'rxjs';
import { ConnectorProvider, ProviderType } from '../../../../../../../shared/types/connector-provider';

interface DialogData {
  type: ProviderType;
}

@Component({
  selector: 'app-provider-dialog',
  templateUrl: './provider-dialog.component.html',
  styleUrls: ['./provider-dialog.component.scss']
})
export class ProviderDialogComponent implements OnInit {

  provider$: Observable<ConnectorProvider>;

  // TODO Amit - mocking "loading accounts"
  isInitialized = false;

  constructor(@Inject(MAT_DIALOG_DATA) private data: DialogData,
              private dialogRef: MatDialogRef<ProviderDialogComponent>,
              private store: Store) {
    //
  }

  ngOnInit() {
    this.provider$ = this.store.select<ConnectorProvider>(state => state.connectorsProviders.entities[this.data.type]);

    setTimeout(() => this.isInitialized = true, 1000);
  }

  async addAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new AddProviderAccount(this.data.type, organizationId));
  }

  close() {
    return this.dialogRef.close();
  }
}
