import {Injectable} from '@angular/core';
import {ProvidersService} from '@core/services/providers/providers.service';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {AddProviderAccount, FetchProviders} from '@store/providers/providers.actions';
import {keyBy} from 'lodash';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {Provider} from '../../../../../shared/types/provider';
import {OAUTH_TYPES} from '../../../../../shared/interfaces/oauth';

export interface ProvidersStateModel {
  isInitialized: boolean;
  collection: Provider[];
  entities: Dictionary<Provider>;
}

const initialState: ProvidersStateModel = {
  isInitialized: false,
  collection: [],
  entities: {}
};

@Injectable()
@State<ProvidersStateModel>({
  name: 'providers',
  defaults: initialState
})
export class ConnectorsProvidersState implements NgxsOnInit {

  constructor(private service: ProvidersService) {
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
      entities: keyBy<Provider>(collection, 'type'),
      collection,
    });
  }

  /**
   * Get a list of available connectors
   */
  @Action(AddProviderAccount)
  async addAccount({getState}: StateContext<ProvidersStateModel>, {type, organizationId}: AddProviderAccount) {
    const {entities} = getState();
    const provider = entities[type];

    switch (provider.oAuthType) {
      case OAUTH_TYPES.USER_GRANT:
        const redirectUri = await this.service.getRedirectUri(provider.type, organizationId);
        window.open(redirectUri, "oauth", "menubar=1,resizable=1,width=500,height=500");
        break;

      case OAUTH_TYPES.CLIENT_CREDENTIALS:
        alert('TODO'); // TODO
        break;

      default:
        throw new Error('Unknown oAuthType');
    }
  }
}
