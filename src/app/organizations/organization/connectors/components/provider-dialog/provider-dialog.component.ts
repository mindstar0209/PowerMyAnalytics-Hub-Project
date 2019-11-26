import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Navigate } from '@ngxs/router-plugin';
import { Store } from '@ngxs/store';
import { Observable } from 'rxjs';
import { Provider, ProviderType } from '../../../../../../../shared/types/provider';

interface DialogData {
  type: ProviderType;
}

@Component({
  selector: 'app-provider-dialog',
  templateUrl: './provider-dialog.component.html',
  styleUrls: ['./provider-dialog.component.scss']
})
export class ProviderDialogComponent implements OnInit {

  provider$: Observable<Provider>;

  // TODO Amit - mocking "loading accounts"
  isInitialized = false;

  constructor(@Inject(MAT_DIALOG_DATA) private data: DialogData,
              private dialogRef: MatDialogRef<ProviderDialogComponent>,
              private store: Store) {
    //
  }

  ngOnInit() {
    this.provider$ = this.store.select<Provider>(state => state.providers.entities[this.data.type]);

    setTimeout(() => this.isInitialized = true, 1000);
  }

  close() {
    return this.dialogRef.close();
  }

}
