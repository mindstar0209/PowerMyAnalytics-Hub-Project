import {Injectable} from '@angular/core';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {Action, State, StateContext, Store} from '@ngxs/store';
import {DisplayError} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {SchemaItem, FakerType} from '@pma/shared/types/connector';
import {
  GetConnectorSchema,
  GetConnectorSchemaInformation,
  GetConnectorSchemaCompetitor,
  UpdateSchemaField,
  RemoveSchemaField,
} from './connector.actions';
import {catchError} from 'rxjs/operators';

export interface CompetitorInfo {
  name: string;
  label: string; // Not stored in database
  description: string; // Not stored in database
  notesPublic: string;
  notesPrivate: string;
}

export interface SchemaInfo {
  [key: string]: {
    [key: string]: {
      label: string;
      description: string;
      isHidden?: boolean;
      isAdvanced?: boolean;
      isPII?: boolean; // Personally identifiable information
      faker?: FakerType;
      competitors?: {
        [key: string]: CompetitorInfo;
      };
    };
  };
}

export interface ConnectorStateModel {
  schema: SchemaItem[];
  schemaInfo: SchemaInfo;
  schemaCompetitor: any[];
}

const initialState: ConnectorStateModel = {
  schema: null,
  schemaInfo: null,
  schemaCompetitor: [],
};

@Injectable()
@State<ConnectorStateModel>({
  name: 'connector',
  defaults: initialState,
})
export class ConnectorState {
  constructor(private service: ConnectorsService, private httpErrorsService: HttpErrorsService, private store: Store) {
    //
  }

  @Action(GetConnectorSchema, {cancelUncompleted: true})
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

  @Action(GetConnectorSchemaInformation, {cancelUncompleted: true})
  async getSchemaInformation(
    {patchState, dispatch}: StateContext<ConnectorStateModel>,
    {type}: GetConnectorSchemaInformation
  ) {
    patchState({schemaInfo: null});

    let schemaInfo;
    try {
      schemaInfo = await this.service.getSchemaInfo(type);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({schemaInfo});
  }

  @Action(GetConnectorSchemaCompetitor, {cancelUncompleted: true})
  async getConnectorSchemaCompetitor(
    {patchState, dispatch}: StateContext<ConnectorStateModel>,
    {type, competitor}: GetConnectorSchemaCompetitor
  ) {
    patchState({schemaCompetitor: null});

    let schemaCompetitor = [];
    try {
      schemaCompetitor = await this.service.getSchemaCompetitor(competitor, type);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({schemaCompetitor});
  }

  @Action(UpdateSchemaField)
  updateSchemaField(
    {patchState, dispatch}: StateContext<ConnectorStateModel>,
    {type, lang, field, key, value}: UpdateSchemaField
  ) {
    return this.service
      .updateSchemaField(type, lang, field, key, value)
      .pipe(catchError(e => dispatch(new DisplayError(this.httpErrorsService.translateError(e)))));
  }

  @Action(RemoveSchemaField)
  removeSchemaField(
    {patchState, dispatch}: StateContext<ConnectorStateModel>,
    {type, lang, field, key}: RemoveSchemaField
  ) {
    return this.service
      .removeSchemaField(type, lang, field, key)
      .pipe(catchError(e => dispatch(new DisplayError(this.httpErrorsService.translateError(e)))));
  }
}
