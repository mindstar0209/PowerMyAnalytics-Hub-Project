import {Injectable} from '@angular/core';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {ProviderAccountModel} from '../../../../../shared/types/account';
import {InitializeGAImport, InitializeGAImportConnector, StreamGoogleAccounts} from '@store/google-analytics/google-analytics.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel, OrganizationModelGoogleAnalyticsImport} from '../../../../../shared/types/organization';
import {filter, first, map, switchMap, tap} from 'rxjs/operators';
import {AccountsService} from '@core/services/accounts/accounts.service';
import {dayMinutes, timeZoneOffset} from '../../../../../functions/src/utils/date/date';

export interface GoogleAnalyticsStateModel {
  isInitialized: boolean;
  accounts: ProviderAccountModel[];
  import: {
    settings: Partial<OrganizationModelGoogleAnalyticsImport>,
    connectorConfig: any;
  }
}

const initialState: GoogleAnalyticsStateModel = {
  isInitialized: false,
  accounts: [],
  import: undefined
};

let sixAMLocal = 6 * 60 - timeZoneOffset;
sixAMLocal = sixAMLocal > 0 ? sixAMLocal : sixAMLocal + dayMinutes;

@Injectable()
@State<GoogleAnalyticsStateModel>({
  name: 'googleAnalytics',
  defaults: initialState
})
export class GoogleAnalyticsState implements NgxsOnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private accountsService: AccountsService) {
    //
  }

  /**
   * On initializing ConnectorsProvidersState
   */
  ngxsOnInit({dispatch}: StateContext<GoogleAnalyticsStateModel>) {
    dispatch(StreamGoogleAccounts);
  }

  @Action(StreamGoogleAccounts)
  stream({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>) {
    return this.organization$.pipe(
      filter(Boolean),
      map((organization: OrganizationModel) => Array.from(organization.connections.values())),
      tap(connections => console.log(connections)),
      map(connections => connections.filter(c => c.type === 'google').map(c => c.id)),
      tap(connectionIds => patchState({isInitialized: false, accounts: []})),
      switchMap(connectionIds => this.accountsService.list(connectionIds)),
      map(accounts => patchState({
        isInitialized: true,
        accounts
      }))
    );
  }

  @Action(InitializeGAImport)
  initImport({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>, {importId}: InitializeGAImport) {
    patchState({
      import: undefined
    });

    if (importId) {
      this.organization$.pipe(
        first(),
        tap(organization => {
          const settings = organization.gaImports[importId];
          patchState({import: {settings, connectorConfig: undefined}});
          if (settings) {
            dispatch(new InitializeGAImportConnector(settings.connectorType));
          }
        }),
      ).subscribe();
    } else {
      patchState({
        import: {
          settings: {
            connectorType: undefined,
            connectorQuery: {},
            timeOffset: sixAMLocal,
            ga: {
              accountId: undefined,
              propertyId: undefined,
              dataSourceId: undefined,
              profileId: undefined
            },
            defaultValues: {
              source: '',
              medium: 'cpc'
            }
          },
          connectorConfig: undefined
        }
      })
    }
  }

  @Action(InitializeGAImportConnector)
  initImportConnector({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>, {type}: InitializeGAImportConnector) {

  }
}
