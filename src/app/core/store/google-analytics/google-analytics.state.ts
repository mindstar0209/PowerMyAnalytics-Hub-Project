import {Injectable} from '@angular/core';
import {AccountsService} from '@core/services/accounts/accounts.service';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {FetchGAAccounts, FetchGADataSources, FetchGAProfiles, FetchGAProperties, FilterGAProfiles, InitializeGAImport, InitializeGAImportConnectorConfig, StreamGoogleAccounts} from '@store/google-analytics/google-analytics.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {filter, first, map, switchMap, tap} from 'rxjs/operators';
import {dayMinutes, timeZoneOffset} from '../../../../../functions/src/utils/date/date';
import {ProviderAccountModel} from '../../../../../shared/types/account';
import {OrganizationModel, OrganizationModelGoogleAnalyticsImport} from '../../../../../shared/types/organization';
import {GAAccount, GAAccountProperty, GADataSource, GAProfile} from '../../../../../shared/interfaces/google-analytics.interface';
import {GoogleAnalyticsService} from '@core/services/google-analytics/google-analytics.service';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {DisplayError} from '@store/app/app.actions';

export interface GoogleAnalyticsImportStateModel {
  settingsForm: {
    model: Partial<OrganizationModelGoogleAnalyticsImport>;
    dirty: boolean;
    status: string;
    errors: {}
  },
  gaAccounts: GAAccount[];
  gaProperties: GAAccountProperty[];
  gaDataSources: GADataSource[];
  gaProfiles: GAProfile[];
  gaFilteredProfiles: GAProfile[];
  connectorConfig: any;
}

export interface GoogleAnalyticsStateModel {
  isInitialized: boolean;
  accounts: ProviderAccountModel[];

  isImportInitialized: boolean;
  import: GoogleAnalyticsImportStateModel
}

let sixAMLocal = 6 * 60 - timeZoneOffset;
sixAMLocal = sixAMLocal > 0 ? sixAMLocal : sixAMLocal + dayMinutes;

const initialImport: GoogleAnalyticsImportStateModel = {
  settingsForm: {
    model: {
      connectorType: undefined,
      connectorQuery: {},
      timeOffset: sixAMLocal,
      ga: {
        accountId: undefined,
        webPropertyId: undefined,
        dataSourceId: undefined,
        profileId: undefined
      },
      connector: {
        type: undefined
      },
      defaultValues: {
        source: '',
        medium: 'cpc'
      }
    },
    dirty: false,
    status: '',
    errors: {}
  },
  gaAccounts: undefined,
  gaProperties: undefined,
  gaDataSources: undefined,
  gaProfiles: undefined,
  gaFilteredProfiles: undefined,
  connectorConfig: undefined
};

const initialState: GoogleAnalyticsStateModel = {
  isInitialized: false,
  accounts: [],
  isImportInitialized: false,
  import: initialImport
};

@Injectable()
@State<GoogleAnalyticsStateModel>({
  name: 'googleAnalytics',
  defaults: initialState
})
export class GoogleAnalyticsState implements NgxsOnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private accountsService: AccountsService,
              private gaService: GoogleAnalyticsService,
              private connectorsService: ConnectorsService) {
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
      map(connections => connections.filter(c => c.type === 'google').map(c => c.id)),
      tap(connectionIds => patchState({isInitialized: false, accounts: []})),
      switchMap(connectionIds => this.accountsService.list(connectionIds)),
      tap(accounts => patchState({
        isInitialized: true,
        accounts
      }))
    );
  }

  @Action(InitializeGAImport)
  initImport({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>, {importId}: InitializeGAImport) {
    patchState({isImportInitialized: false});

    if (importId) {
      // TODO edit
      // return this.organization$.pipe(
      //   tap(organization => {
      //     const settingsForm = organization.gaImports[importId];
      //     patchState({import: {settingsForm, connectorConfig: undefined}});
      //     if (settingsForm) {
      //       dispatch(new InitializeGAImportConnectorConfig(settingsForm.connectorType));
      //     }
      //   }),
      // );
    } else {
      patchState({
        isImportInitialized: true,
        import: initialImport
      });
    }
  }

  @Action(FetchGAAccounts)
  fetchGAAccounts({patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {accountId}: FetchGAAccounts) {
    return this.organization$.pipe(
      filter(Boolean),
      first(),
      switchMap((organization: OrganizationModel) => this.gaService.getAccounts(organization.id, accountId)),
      tap((gaAccounts: GAAccount[]) => patchState({
        import: {
          ...getState().import,
          gaAccounts
        }
      })),
    );
  }


  @Action(FetchGADataSources)
  fetchGADataSources({patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {gaAccountId, gaWebPropertyId}: FetchGADataSources) {
    const accountId = getState().import.settingsForm.model.accountId;
    return this.organization$.pipe(
      filter(Boolean),
      first(),
      switchMap((organization: OrganizationModel) => this.gaService.getDataSources(organization.id, accountId, gaAccountId, gaWebPropertyId)),
      tap((gaDataSources: GADataSource[]) => patchState({
        import: {
          ...getState().import,
          gaDataSources
        }
      })),
    );
  }

  @Action(FetchGAProfiles)
  fetchGAProfiles({patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {gaAccountId, gaWebPropertyId}: FetchGAProfiles) {
    const accountId = getState().import.settingsForm.model.accountId;
    return this.organization$.pipe(
      filter(Boolean),
      first(),
      switchMap((organization: OrganizationModel) => this.gaService.getProfiles(organization.id, accountId, gaAccountId, gaWebPropertyId)),
      tap((gaProfiles: GAProfile[]) => patchState({
        import: {
          ...getState().import,
          gaProfiles
        }
      })),
    );
  }

  @Action(FetchGAProperties)
  fetchGAAccountProperties({patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {gaAccountId}: FetchGAProperties) {
    const gaImport = getState().import;

    return patchState({
      import: {
        ...gaImport,
        gaProperties: gaImport.gaAccounts.find(({id}) => id === gaAccountId).properties
      }
    });
  }

  @Action(FilterGAProfiles)
  filterGAProfiles({patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {gaDataSourceId}: FilterGAProfiles) {
    const gaImport = getState().import;

    const dataSource = getState().import.gaDataSources.find(({id}) => id === gaDataSourceId);
    const profiles = new Set(dataSource.profiles);

    const gaFilteredProfiles = gaImport.gaProfiles.filter(({id}) => profiles.has(id));

    return patchState({
      import: {
        ...gaImport,
        gaFilteredProfiles
      }
    });
  }

  @Action(InitializeGAImportConnectorConfig)
  async initImportConnector({dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {type, accountId, organizationId}: InitializeGAImportConnectorConfig) {
    console.error({type, accountId, organizationId});

    let connectorConfig;
    try {
      connectorConfig = await this.connectorsService.getConfig(type, organizationId, accountId);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
    const gaImport = getState().import;

    return patchState({
      import: {
        ...gaImport,
        connectorConfig
      }
    });
  }
}
