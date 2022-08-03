import {Injectable} from '@angular/core';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {Action, NgxsOnInit, Select, State, StateContext, Store} from '@ngxs/store';
import {
  BackfillEntity,
  FetchConnectors,
  GetBackfillHistory,
  GetConnectorReportTypes,
  StopSyncTemplateStatuses,
  SyncTemplateStatuses,
} from '@store/connectors/connectors.actions';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {keyBy} from 'lodash';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {filter, first, map, switchMap, tap} from 'rxjs/operators';
import {Observable, of, Subscription} from 'rxjs';
import {EntityLogModel} from '@pma/shared/types/logs';
import {retryPromise} from '@pma/shared/utils/retry/retry';

export interface BackfillJobItem {
  date: string;
  start: string;
  end: string;
  subType: string;
  finishDate: string;
  status?: string;
}

export interface ConnectorsStateModel {
  isInitialized: boolean;
  collection: ConnectorModel[];
  entities: Dictionary<ConnectorModel>;
  templateStatus: Dictionary<number>;
  historicStatuses: EntityLogModel[];
  backfillHistory: BackfillJobItem[];
  backfillReportTypes: string[];
}

const initialState: ConnectorsStateModel = {
  isInitialized: false,
  collection: [],
  entities: {},
  templateStatus: {},
  historicStatuses: [],
  backfillHistory: null,
  backfillReportTypes: [],
};

@Injectable()
@State<ConnectorsStateModel>({
  name: 'connectors',
  defaults: initialState,
})
export class ConnectorsState implements NgxsOnInit {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  private statusesSubscription: Subscription;
  private historicStatusesSubscription: Subscription;

  constructor(private service: ConnectorsService, private httpErrorsService: HttpErrorsService, private store: Store) {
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
  async fetch({patchState, dispatch}: StateContext<ConnectorsStateModel>) {
    let collection;
    try {
      collection = await retryPromise(() => this.service.list());
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    return patchState({
      isInitialized: true,
      entities: keyBy<ConnectorModel>(collection, 'type'),
      collection,
    });
  }

  @Action(SyncTemplateStatuses)
  async syncStatuses({patchState}: StateContext<ConnectorsStateModel>) {
    const statuses = this.service
      .getTemplateStatuses()
      .pipe(tap(templateStatus => patchState({templateStatus: templateStatus || {}})));
    this.statusesSubscription = statuses.subscribe();

    if (!this.historicStatusesSubscription) {
      this.historicStatusesSubscription = this.connectors$
        .pipe(
          filter(state => state.isInitialized),
          first(),
          map(state => state.collection.map(c => c.type)),
          switchMap(types => this.service.getTemplateHistoricStatuses(7)),
          tap(historicStatuses => patchState({historicStatuses}))
        )
        .subscribe();
    }
  }

  @Action(StopSyncTemplateStatuses)
  async stopSyncStatuses({patchState}: StateContext<ConnectorsStateModel>) {
    patchState({templateStatus: initialState.templateStatus});
    this.statusesSubscription.unsubscribe();
  }

  @Action(BackfillEntity)
  async backfillEntity(
    {dispatch}: StateContext<ConnectorsStateModel>,
    {accountId, connector, usageKey, start, end, reportTypes}: BackfillEntity
  ) {
    dispatch(StartLoading);
    const organizationId = this.store.snapshot().organizations.selectedId;

    let backfill;
    try {
      backfill = await this.service.backfill(organizationId, accountId, connector, usageKey, start, end, reportTypes);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    dispatch(StopLoading);

    return of(backfill);
  }

  @Action(GetBackfillHistory)
  async getBackfillHistory(
    {patchState, dispatch}: StateContext<ConnectorsStateModel>,
    {accountId, connector, usageKey}: GetBackfillHistory
  ) {
    patchState({backfillHistory: null});

    const organizationId = this.store.snapshot().organizations.selectedId;

    try {
      const backfillHistory = await this.service.getBackfillHistory(organizationId, accountId, connector, usageKey);
      patchState({backfillHistory});
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }
  }

  @Action(GetConnectorReportTypes)
  async getConnectorReportTypes(
    {patchState, dispatch}: StateContext<ConnectorsStateModel>,
    {connector}: GetConnectorReportTypes
  ) {
    patchState({backfillReportTypes: []});

    try {
      const backfillReportTypes = await this.service.getConnectorReportTypes(connector);
      patchState({backfillReportTypes});
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }
  }
}
