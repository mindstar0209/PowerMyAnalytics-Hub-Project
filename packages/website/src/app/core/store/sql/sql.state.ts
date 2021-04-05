import {Injectable} from '@angular/core';
import {Observable, of} from 'rxjs';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {ConfigItem} from '@pma/shared/types/connector';
import {InitializeConnectorConfig, GetConnectorConfig} from './sql.actions';

export interface SqlStateModel {
  isInitialized: boolean;
  connectorType: string;
  connectorConfig: ConfigItem[];
}

const initialState: SqlStateModel = {
  isInitialized: true,
  connectorType: undefined,
  connectorConfig: undefined
};

@Injectable()
@State<SqlStateModel>({
  name: 'sql',
  defaults: initialState
})
export class SqlState {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private httpErrorsService: HttpErrorsService,
              private connectorsService: ConnectorsService) {
  }

  @Action(InitializeConnectorConfig)
  async initializeConnectorConfig({dispatch, patchState, getState}: StateContext<SqlStateModel>) {
    return patchState(initialState);
  }

  @Action(GetConnectorConfig)
  async getConnectorConfig({dispatch, patchState, getState}: StateContext<SqlStateModel>, {connectorType, accountId, organizationId}: GetConnectorConfig) {
    dispatch(new StartLoading());

    let connectorConfig;
    try {
      console.log('GetConnectorConfig', connectorType, accountId, organizationId);
      connectorConfig = await this.connectorsService.getConfig(connectorType, organizationId, accountId);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    } finally {
      dispatch(new StopLoading());
    }

    return patchState({
      connectorType,
      connectorConfig
    });
  }
}
