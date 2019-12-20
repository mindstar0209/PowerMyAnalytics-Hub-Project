import {Component, Inject, OnInit} from '@angular/core';
import {Observable} from 'rxjs';
import {ConnectorProviderModel} from '../../../../../../../shared/types/connector-provider';
import {Select, Store} from '@ngxs/store';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {ProviderDialogData} from '../provider-dialog/provider-dialog.component';
import {BaseComponent} from '@shared/components/base/base.component';
import {ConfigItem} from '../../../../../../../shared/types/connector';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {takeUntil, tap} from 'rxjs/operators';
import {AddProviderCredentialsAccount} from '@store/providers/providers.actions';

@Component({
  selector: 'app-provider-credentials-dialog',
  templateUrl: './provider-credentials-dialog.component.html',
  styleUrls: ['./provider-credentials-dialog.component.scss']
})
export class ProviderCredentialsDialogComponent extends BaseComponent implements OnInit {

  provider$: Observable<ConnectorProviderModel>;
  @Select(state => state.connectorsProviders.credentialsFields) fields$: Observable<ConfigItem[]>;

  form: FormGroup = new FormGroup({}); // Initialize empty form

  constructor(@Inject(MAT_DIALOG_DATA) private data: ProviderDialogData,
              private dialogRef: MatDialogRef<ProviderCredentialsDialogComponent>,
              private store: Store) {
    super();
  }

  ngOnInit() {
    this.provider$ = this.store.select<ConnectorProviderModel>(state => state.connectorsProviders.entities[this.data.type]);
  }

  async connect() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new AddProviderCredentialsAccount(this.data.type, organizationId, this.form.value));
  }

  close() {
    console.log(this.dialogRef)
    return this.dialogRef.close();
  }
}
