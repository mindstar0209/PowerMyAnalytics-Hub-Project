import {Component, Inject} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {AddProviderCredentialsAccount} from '@store/providers/providers.actions';
import {Observable} from 'rxjs';
import {ConfigItem} from '@pma/shared/types/connector';
import {takeUntil, tap} from 'rxjs/operators';
import {ProviderType} from '@pma/shared/types/connector-provider';

export interface ProviderDialogData {
  type: ProviderType;
  callback?: CallableFunction;
}

@Component({
  selector: 'app-provider-credentials-dialog',
  templateUrl: './provider-credentials-dialog.component.html',
  styleUrls: ['./provider-credentials-dialog.component.scss']
})
export class ProviderCredentialsDialogComponent extends BaseComponent {

  @Select(state => state.connectorsProviders.credentialsFields) fields$: Observable<ConfigItem[]>;

  form: FormGroup = new FormGroup({}); // Initialize empty form

  constructor(@Inject(MAT_DIALOG_DATA) private data: ProviderDialogData,
              private dialogRef: MatDialogRef<ProviderCredentialsDialogComponent>,
              private store: Store) {
    super();
  }

  async connect() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    if (this.data.callback) { // If has explicit callback, for example 2-step-auth
      this.data.callback(this.form.value);
      return this.dialogRef.close();
    } else { // default behavior for client-credentials authentication
      this.store.dispatch(new AddProviderCredentialsAccount(this.data.type, organizationId, this.form.value)).pipe(
        tap(() => this.dialogRef.close()),
        takeUntil(this.ngUnsubscribe)
      ).subscribe();
    }
  }
}
