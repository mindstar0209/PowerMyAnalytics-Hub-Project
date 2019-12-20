import {Injectable} from '@angular/core';
import {ConnectorsProvidersService} from '@core/services/conntectors-providers/connectors-providers.service';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {AddProviderCredentialsAccount, FetchProviderCredentialsFields, FetchProviders, OpenOAuthWindow} from '@store/providers/providers.actions';
import {keyBy} from 'lodash';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {ConnectorProviderModel} from '../../../../../shared/types/connector-provider';
import {ConfigItem} from '../../../../../shared/types/connector';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';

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

  constructor(private service: ConnectorsProvidersService) {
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
  async fetch({patchState, dispatch}: StateContext<ProvidersStateModel>) {
    let collection;
    try {
      collection = await this.service.list();
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return patchState({
      isInitialized: true,
      entities: keyBy<ConnectorProviderModel>(collection, 'type'),
      collection,
    });
  }

  /**
   * Add an account to a provider
   */
  @Action(OpenOAuthWindow)
  async openOAuthWindow({getState, patchState, dispatch}: StateContext<ProvidersStateModel>, {type, organizationId}: OpenOAuthWindow) {
    dispatch(new StartLoading());

    let redirectUri;
    try {
      redirectUri = await this.service.getRedirectUri(type, organizationId);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    // Open popup window
    const height = 500;
    const width = 500;
    const left = (window.innerWidth / 2) - (width / 2);
    const top = (window.innerHeight / 2) - (height / 2);
    const w = window.open(redirectUri, 'oauth', 'width=' + width + ', height=' + height + ', top=' + top + ', left=' + left);
    // TODO cross domain listen?
    w.addEventListener('beforeunload', (event) => {
      alert();
      console.error('done');
      dispatch(new StopLoading());
    });
  }

  /**
   * Add an account to a provider
   */
  @Action(AddProviderCredentialsAccount)
  async addAccountByCredentials({patchState, dispatch}: StateContext<ProvidersStateModel>, {type, organizationId, formValue}: AddProviderCredentialsAccount) {
    dispatch(new StartLoading());

    try {
      await this.service.connectAccount(type, organizationId, formValue);
    } catch (e) {
      dispatch(new DisplayError(e));
    } finally {
      dispatch(new StopLoading());
    }
  }

  /**
   * Get a list of available connectors
   */
  @Action(FetchProviderCredentialsFields)
  async fetchFields({patchState, dispatch}: StateContext<ProvidersStateModel>, {type}: FetchProviderCredentialsFields) {
    patchState({credentialsFields: initialState.credentialsFields});

    let fields;
    try {
      fields = await this.service.getFields(type);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return patchState({credentialsFields: fields});
  }
}
