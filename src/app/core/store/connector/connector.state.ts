import {Injectable} from '@angular/core';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {Action, NgxsOnInit, Select, State, StateContext, Store} from '@ngxs/store';
import {BackfillEntity, FetchConnectors, StopSyncTemplateStatuses, SyncTemplateStatuses} from '@store/connectors/connectors.actions';
import {ConnectorModel} from '../../../../../shared/types/connector/connector.model';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {keyBy} from 'lodash';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {filter, first, map, switchMap, tap} from 'rxjs/operators';
import {Observable, of, Subscription} from 'rxjs';
import {EntityLogModel} from '../../../../../shared/types/logs';
import {InviteOrganizationMember} from '@store/organizations/organizations.actions';
import {OrganizationsStateModel} from '@store/organizations/organizations.state';
import {SchemaItem} from '../../../../../shared/types/connector';
import {GetConnectorSchema, GetConnectorSchemaInformation, UpdateSchemaField} from './connector.actions';

export interface SchemaInfo {
  [key: string]: {
    [key: string]: {
      label: string,
      description: string
    }
  }
}

export interface ConnectorStateModel {
  schema: SchemaItem[],
  schemaInfo: SchemaInfo
}

const initialState: ConnectorStateModel = {
  schema: null,
  schemaInfo: null
};

@Injectable()
@State<ConnectorStateModel>({
  name: 'connector',
  defaults: initialState
})
export class ConnectorState {

  constructor(private service: ConnectorsService, private httpErrorsService: HttpErrorsService, private store: Store) {
    //
  }

  @Action(GetConnectorSchema)
  async getSchema({patchState, dispatch}: StateContext<ConnectorStateModel>, {type}: GetConnectorSchema) {
    patchState({schema: null});

    let schema;
    try {
      schema = await this.service.getSchema(type);
      console.log({schema})
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({schema});
  }

  @Action(GetConnectorSchemaInformation)
  async getSchemaInformation({patchState, dispatch}: StateContext<ConnectorStateModel>, {type}: GetConnectorSchemaInformation) {
    patchState({schemaInfo: null});

    let schemaInfo;
    try {
      schemaInfo = await this.service.getSchemaInfo(type);
      console.log({schemaInfo})

    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({schemaInfo});
  }

  @Action(UpdateSchemaField)
  async updateSchemaField({patchState, dispatch}: StateContext<ConnectorStateModel>, {type, lang, field, key, value}: UpdateSchemaField) {
    try {
      await this.service.updateSchemaField(type, lang, field, key, value)
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }
  }
}
