import {Injectable} from '@angular/core';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {Action, State, StateContext, Store} from '@ngxs/store';
import {DisplayError} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {SchemaItem} from '@pma/shared/types/connector';
import {GetConnectorSchema, GetConnectorSchemaInformation, UpdateSchemaField} from './connector.actions';

export interface FakerType {
  class: string;
  subclass: string;
  customCsv: string; // Use when class == 'CUSTOM'
  isManual: boolean;
}

export interface SchemaInfo {
  [key: string]: {
    [key: string]: {
      label: string;
      description: string;
      faker?: FakerType;
    }
  };
}

export interface ConnectorStateModel {
  schema: SchemaItem[];
  schemaInfo: SchemaInfo;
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

  @Action(GetConnectorSchema, { cancelUncompleted: true })
  async getSchema({patchState, dispatch}: StateContext<ConnectorStateModel>, {type}: GetConnectorSchema) {
    patchState({schema: null});

    let schema;
    try {
      schema = await this.service.getSchema(type);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({schema});
  }

  @Action(GetConnectorSchemaInformation, { cancelUncompleted: true })
  async getSchemaInformation({patchState, dispatch}: StateContext<ConnectorStateModel>, {type}: GetConnectorSchemaInformation) {
    patchState({schemaInfo: null});

    let schemaInfo;
    try {
      schemaInfo = await this.service.getSchemaInfo(type);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({schemaInfo});
  }

  @Action(UpdateSchemaField)
  async updateSchemaField({patchState, dispatch}: StateContext<ConnectorStateModel>, {type, lang, field, key, value}: UpdateSchemaField) {
    try {
      await this.service.updateSchemaField(type, lang, field, key, value);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }
  }
}
