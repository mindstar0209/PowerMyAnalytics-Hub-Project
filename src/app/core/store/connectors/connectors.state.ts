import {Injectable} from '@angular/core';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {Action, NgxsOnInit, State, StateContext} from '@ngxs/store';
import {FetchConnectors, StopSyncTemplateStatuses, SyncTemplateStatuses} from '@store/connectors/connectors.actions';
import {ConnectorModel} from '../../../../../shared/types/connector/connector.model';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {keyBy} from 'lodash';
import {DisplayError} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {tap} from 'rxjs/operators';
import {Subscription} from 'rxjs';

export interface ConnectorsStateModel {
  isInitialized: boolean;
  collection: ConnectorModel[];
  entities: Dictionary<ConnectorModel>;
  templateStatus: Dictionary<boolean>;
}

const initialState: ConnectorsStateModel = {
  isInitialized: false,
  collection: [],
  entities: {},
  templateStatus: {}
};

@Injectable()
@State<ConnectorsStateModel>({
  name: 'connectors',
  defaults: initialState
})
export class ConnectorsState implements NgxsOnInit {

  private statusesSubscription: Subscription;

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
  }

  @Action(StopSyncTemplateStatuses)
  async stopSyncStatuses({patchState}: StateContext<ConnectorsStateModel>) {
    patchState({templateStatus: initialState.templateStatus});
    this.statusesSubscription.unsubscribe();
    delete this.statusesSubscription;
  }
}
