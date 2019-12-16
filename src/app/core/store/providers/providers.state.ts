import {Injectable} from '@angular/core';
import {ConnectorsProvidersService} from '@core/services/conntectors-providers/connectors-providers.service';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {AddProviderAccount, AddProviderCredentialsAccount, FetchProviderCredentialsFields, FetchProviders} from '@store/providers/providers.actions';
import {keyBy} from 'lodash';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {OAUTH_TYPES} from '../../../../../shared/interfaces/oauth';
import {ConnectorProviderModel} from '../../../../../shared/types/connector-provider';
import {ConfigItem} from '../../../../../shared/types/connector';
import {MatDialog} from '@angular/material/dialog';
import {ProviderDialogComponent} from '../../../organizations/organization/providers/components/provider-dialog/provider-dialog.component';
import {ProviderCredentialsDialogComponent} from '../../../organizations/organization/providers/components/provider-credentials-dialog/provider-credentials-dialog.component';

export interface ProvidersStateModel {
  isInitialized: boolean;
  collection: ConnectorProviderModel[];
  entities: Dictionary<ConnectorProviderModel>;
  credentialsFields: ConfigItem[];
}

const initialState: ProvidersStateModel = {
  isInitialized: false,
  collection: [],
  entities: {},
  credentialsFields: []
};

@Injectable()
@State<ProvidersStateModel>({
  name: 'connectorsProviders',
  defaults: initialState
})
export class ConnectorsProvidersState implements NgxsOnInit {

  constructor(private service: ConnectorsProvidersService, private dialog: MatDialog) {
    //
  }

  /**
   * On initializing ConnectorsProvidersState
   */
  ngxsOnInit({dispatch}: StateContext<ProvidersStateModel>) {
    dispatch(FetchProviders);
  }


  /**
   * Get a list of available connectors
   */
  @Action(FetchProviders)
  async fetch({patchState}: StateContext<ProvidersStateModel>) {
    const collection = await this.service.list();

    return patchState({
      isInitialized: true,
      entities: keyBy<ConnectorProviderModel>(collection, 'type'),
      collection,
    });
  }

  /**
   * Add an account to a provider
   */
  @Action(AddProviderAccount)
  async addAccount({getState, patchState, dispatch}: StateContext<ProvidersStateModel>, {type, organizationId}: AddProviderAccount) {
    const {entities} = getState();
    const provider = entities[type];

    switch (provider.oAuthType) {
      case OAUTH_TYPES.USER_GRANT:
        const redirectUri = await this.service.getRedirectUri(provider.type, organizationId);

        // Open popup window
        const height = 500;
        const width = 500;
        const left = (window.innerWidth / 2) - (width / 2);
        const top = (window.innerHeight / 2) - (height / 2);
        window.open(redirectUri, 'oauth', 'toolbar=no, location=no, directories=no, status=no, copyhistory=no, width=' + width + ', height=' + height + ', top=' + top + ', left=' + left);
        break;

      case OAUTH_TYPES.CLIENT_CREDENTIALS:
        patchState({credentialsFields: initialState.credentialsFields});

        dispatch(new FetchProviderCredentialsFields(type));

        this.dialog.open(ProviderCredentialsDialogComponent, {
          data: {type},
          panelClass: ['main-dialog']
        });
        break;

      default:
        throw new Error('Unknown oAuthType');
    }
  }

  /**
   * Add an account to a provider
   */
  @Action(AddProviderCredentialsAccount)
  async addAccountByCredentials({getState, patchState, dispatch}: StateContext<ProvidersStateModel>, {type, organizationId, formValue}: AddProviderCredentialsAccount) {
    await this.service.connectAccount(type, organizationId, formValue);
  }

  /**
   * Get a list of available connectors
   */
  @Action(FetchProviderCredentialsFields)
  async fetchFields({patchState}: StateContext<ProvidersStateModel>, {type}: FetchProviderCredentialsFields) {
    const fields = await this.service.getFields(type);

    return patchState({credentialsFields: fields});
  }
}
