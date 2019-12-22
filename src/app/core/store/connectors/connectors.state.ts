import {Injectable} from '@angular/core';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {FetchConnectors} from '@store/connectors/connectors.actions';
import {Connector} from '../../../../../shared/types/connector';
import {ConnectorModel} from '../../../../../shared/types/connector/connector.model';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {ConnectorProviderModel} from '../../../../../shared/types/connector-provider';
import {keyBy} from 'lodash';
import {DisplayError} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';

export interface ConnectorsStateModel {
  isInitialized: boolean;
  collection: ConnectorModel[];
  entities: Dictionary<ConnectorModel>;

}

const initialState: ConnectorsStateModel = {
  isInitialized: false,
  collection: [],
  entities: {}
};

@Injectable()
@State<ConnectorsStateModel>({
  name: 'connectors',
  defaults: initialState
})
export class ConnectorsState implements NgxsOnInit {

  constructor(private service: ConnectorsService, private httpErrorsService: HttpErrorsService) {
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
  async fetch({patchState,dispatch}: StateContext<ConnectorsStateModel>) {
    let collection;
    try {
      collection = await this.service.list();
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({
      isInitialized: true,
      entities: keyBy<ConnectorModel>(collection, 'type'),
      collection
    });
  }
}
