import { Injectable } from '@angular/core';
import { ProvidersService } from '@core/services/providers/providers.service';
import { Action, NgxsOnInit, State, StateContext } from '@ngxs/store';
import { FetchProviders } from '@store/providers/providers.actions';
import { keyBy } from 'lodash';
import { Dictionary } from '../../../../../shared/interfaces/dictionary.interface';
import { Provider } from '../../../../../shared/types/provider';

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
}
