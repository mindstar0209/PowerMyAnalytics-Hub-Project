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

export interface ConnectorsStateModel {
  isInitialized: boolean;
  collection: ConnectorModel[];
  entities: Dictionary<ConnectorModel>;
  templateStatus: Dictionary<boolean>;
  historicStatuses: EntityLogModel[];
}

const initialState: ConnectorsStateModel = {
  isInitialized: false,
  collection: [],
  entities: {},
  templateStatus: {},
  historicStatuses: []
};

@Injectable()
@State<ConnectorsStateModel>({
  name: 'connectors',
  defaults: initialState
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

  @Action(SyncTemplateStatuses)
  async syncStatuses({patchState}: StateContext<ConnectorsStateModel>) {
    const statuses = this.service.getTemplateStatuses().pipe(
      tap((templateStatus: Dictionary<boolean>) => patchState({templateStatus}))
    );
    this.statusesSubscription = statuses.subscribe();

    if (!this.historicStatusesSubscription) {
      this.historicStatusesSubscription = this.connectors$.pipe(
        filter(state => state.isInitialized),
        first(),
        map(state => state.collection.map(c => c.type)),
        switchMap(types => this.service.getTemplateHistoricStatuses(7)),
        tap(historicStatuses => patchState({historicStatuses})),
      ).subscribe();
    }
  }

  @Action(StopSyncTemplateStatuses)
  async stopSyncStatuses({patchState}: StateContext<ConnectorsStateModel>) {
    patchState({templateStatus: initialState.templateStatus});
    this.statusesSubscription.unsubscribe();
    delete this.statusesSubscription;
  }

  @Action(BackfillEntity)
  async backfillEntity({patchState, dispatch}: StateContext<ConnectorsStateModel>, {accountId, connector, usageKey, start, end}: BackfillEntity) {
    dispatch(StartLoading);
    const organizationId = this.store.snapshot().organizations.selectedId;

    let backfill;
    try {
      backfill = await this.service.backfill(organizationId, accountId, connector, usageKey, start, end);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    dispatch(StopLoading);

    return of(backfill);
  }
}
