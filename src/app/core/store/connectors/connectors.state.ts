import {Injectable} from '@angular/core';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {FetchConnectors} from '@store/connectors/connectors.actions';
import {Connector} from '../../../../../shared/types/connector';
import {ConnectorModel} from '../../../../../shared/types/connector/connector.model';

export interface ConnectorsStateModel {
  isInitialized: boolean;
  collection: ConnectorModel[];
}

const initialState: ConnectorsStateModel = {
  isInitialized: false,
  collection: [],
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
    dispatch(FetchConnectors);
  }


  /**
   * Get a list of available connectors
   */
  @Action(FetchConnectors)
  async fetch({patchState}: StateContext<ConnectorsStateModel>) {
    return patchState({
      isInitialized: true,
      collection: await this.service.list()
    });
  }
}
