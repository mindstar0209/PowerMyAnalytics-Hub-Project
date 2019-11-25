import {Injectable} from '@angular/core';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {Connector} from '../../../../../shared/interfaces/connector.interface';
import {Connectors} from '@store/connectors/connectors.actions';
import {ConnectorsService} from '@core/services/connectors/connectors.service';

export interface ConnectorsStateModel {
  isInitialized: boolean;
  entities: Connector[];
}

const initialState: ConnectorsStateModel = {
  isInitialized: false,
  entities: [],
};

@Injectable()
@State<ConnectorsStateModel>({
  name: 'connectors',
  defaults: initialState
})
export class ConnectorsState implements NgxsOnInit {

  constructor(private service: ConnectorsService) {
    //
  }

  /**
   * On initializing OrganizationsState
   */
  ngxsOnInit({dispatch}: StateContext<ConnectorsStateModel>) {
    dispatch(Connectors.Sync);
  }


  /**
   * Get a list of available connectors
   */
  @Action(Connectors.Sync)
  sync({patchState}: StateContext<ConnectorsStateModel>) {
    this.service.list().subscribe((connectors: Connector[]) =>
      patchState({isInitialized: true, entities: connectors}));
  }
}
