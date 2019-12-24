import { Component, Inject } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Select, Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { AddProviderCredentialsAccount } from '@store/providers/providers.actions';
import { Observable } from 'rxjs';
import { ConfigItem } from '../../../../../../../shared/types/connector';
import { ProviderDialogData } from '../provider-dialog/provider-dialog.component';

@Component({
  selector: 'app-provider-credentials-dialog',
  templateUrl: './provider-credentials-dialog.component.html',
  styleUrls: ['./provider-credentials-dialog.component.scss']
})
export class ProviderCredentialsDialogComponent extends BaseComponent {

  @Select(state => state.connectorsProviders.credentialsFields) fields$: Observable<ConfigItem[]>;

  form: FormGroup = new FormGroup({}); // Initialize empty form

  constructor(@Inject(MAT_DIALOG_DATA) private data: ProviderDialogData,
              private store: Store) {
    super();
  }

  async connect() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new AddProviderCredentialsAccount(this.data.type, organizationId, this.form.value));
  }
}
