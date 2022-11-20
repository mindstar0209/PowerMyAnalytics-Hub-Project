import {Injectable} from '@angular/core';
import {Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, tap} from 'rxjs/operators';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {ExportModel} from '@pma/shared/types/exports';
import {ExportsService} from '@core/services/exports/exports.service';
import {
  StreamExports,
  GetDestinationConfig,
  InitializeDestinationConfig,
  UpdateExportReportsDeleted,
  RunExportTask,
} from '@store/exports/exports.actions';
import {AddExport, UpdateExport, UpdateExportStatus, RemoveExport} from '@store/exports/exports.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {LogsService} from '@core/services/logs/logs.service';

export interface ExportsStateModel {
  isInitialized: boolean;
  exports: ExportModel[];
  destinationConfig: any;
  destinationConfigIsLoading: boolean;
}

const initialState: ExportsStateModel = {
  isInitialized: false,
  exports: [],
  destinationConfig: undefined,
  destinationConfigIsLoading: false,
};

@Injectable()
@State<ExportsStateModel>({
  name: 'exports',
  defaults: initialState,
})
export class ExportsState implements NgxsOnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(
    private service: ExportsService,
    private logService: LogsService,
    private httpErrorsService: HttpErrorsService
  ) {}

  ngxsOnInit({dispatch}: StateContext<ExportsStateModel>) {
    dispatch([StreamExports]);
  }

  @Action(StreamExports)
  streamExports({dispatch, patchState}: StateContext<ExportsStateModel>) {
    return this.organization$.pipe(
      map((organization: OrganizationModel) => (organization ? organization.id : null)),
      distinctUntilChanged(),
      tap(() => patchState({isInitialized: false, exports: []})),
      filter(Boolean),
      switchMap((organizationId: string) => this.service.getExportsList(organizationId)),
      tap(exports => {
        // console.log('StreamExports:', exports);
        patchState({
          isInitialized: true,
          exports,
        });
      }),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(InitializeDestinationConfig)
  async initializeDestinationConfig({dispatch, patchState, getState}: StateContext<ExportsStateModel>) {
    return patchState({
      destinationConfig: undefined,
      destinationConfigIsLoading: false,
    });
  }

  @Action(GetDestinationConfig)
  async getDestinationConfig(
    {dispatch, patchState, getState}: StateContext<ExportsStateModel>,
    {type, organizationId, accountId}: GetDestinationConfig
  ) {
    dispatch(new StartLoading());

    patchState({
      destinationConfigIsLoading: true,
    });

    let destinationConfig;
    try {
      // destinationConfig = await this.service.getConfigMock(type, organizationId, accountId);
      destinationConfig = await this.service.getConfig(type, organizationId, accountId);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    } finally {
      dispatch(new StopLoading());
    }

    return patchState({
      destinationConfig,
      destinationConfigIsLoading: false,
    });
  }

  @Action(AddExport)
  async addExport({dispatch}: StateContext<ExportsStateModel>, {organizationId, theExport}: AddExport) {
    let added;

    try {
      added = await this.service.addExport(organizationId, theExport);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(added);
  }

  @Action(UpdateExport)
  async updateReport({dispatch}: StateContext<ExportsStateModel>, {id, theExport}: UpdateExport) {
    let updated;

    try {
      updated = await this.service.updateExport(id, theExport);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(updated);
  }

  @Action(UpdateExportStatus)
  async updateExportStatus({dispatch}: StateContext<ExportsStateModel>, {id, status}: UpdateExportStatus) {
    let updated;

    try {
      updated = await this.service.updateExportStatus(id, status);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(updated);
  }

  @Action(UpdateExportReportsDeleted)
  async updateExportReportsDeleted(
    {dispatch}: StateContext<ExportsStateModel>,
    {exportIds, isDeleteExports, reportOrGroup, name}: UpdateExportReportsDeleted
  ) {
    let affected;

    try {
      // Either mark the affected exports as invalid, or else delete the affected exports
      if (isDeleteExports) {
        // Delete the affected exports
        affected = await Promise.all(exportIds.map(exportId => this.service.deleteExport(exportId)));
      } else {
        // Update affected export with error status
        affected = await Promise.all(exportIds.map(exportId => this.service.updateExportReportsDeleted(exportId)));
      }
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(affected);
  }

  @Action(RemoveExport)
  async removeExport({dispatch}: StateContext<ExportsStateModel>, {id}: RemoveExport) {
    try {
      return await this.service.deleteExport(id);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
  }

  @Action(RunExportTask)
  async runExportTask({dispatch}: StateContext<ExportsStateModel>, {id}: RunExportTask) {
    dispatch(StartLoading);

    let exportTask;
    try {
      exportTask = await this.service.runExportTask(id);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    dispatch(StopLoading);

    return of(exportTask);
  }
}
