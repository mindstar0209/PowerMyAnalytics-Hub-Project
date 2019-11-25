import {Injectable} from '@angular/core';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {Connectors} from '@store/connectors/connectors.actions';
import {ProvidersService} from '@core/services/providers/providers.service';
import {Providers} from '@store/providers/providers.actions';
import {Provider} from '../../../../../shared/interfaces/provider.interface';

export interface ProvidersStateModel {
  isInitialized: boolean;
  entities: Provider[];
}

const initialState: ProvidersStateModel = {
  isInitialized: false,
  entities: [],
};

@Injectable()
@State<ProvidersStateModel>({
  name: 'providers',
  defaults: initialState
})
export class ProvidersState implements NgxsOnInit {

  constructor(private service: ProvidersService) {
    //
  }

  /**
   * On initializing ProvidersState
   */
  ngxsOnInit({dispatch}: StateContext<ProvidersStateModel>) {
    dispatch(Providers.Sync);
  }


  /**
   * Get a list of available connectors
   */
  @Action(Providers.Sync)
  async sync({patchState}: StateContext<ProvidersStateModel>) {
    this.service.list().subscribe((providers: Provider[]) =>
      patchState({isInitialized: true, entities: providers}));
  }
}
