import { Injectable } from '@angular/core';
import { ProvidersService } from '@core/services/providers/providers.service';
import { Action, NgxsOnInit, State, StateContext } from '@ngxs/store';
import { FetchProviders } from '@store/providers/providers.actions';
import { Provider } from '../../../../../shared/interfaces/provider.interface';

export interface ProvidersStateModel {
  isInitialized: boolean;
  collection: Provider[];
}

const initialState: ProvidersStateModel = {
  isInitialized: false,
  collection: [],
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
    return patchState({
      isInitialized: true,
      collection: await this.service.list()
    });
  }
}
