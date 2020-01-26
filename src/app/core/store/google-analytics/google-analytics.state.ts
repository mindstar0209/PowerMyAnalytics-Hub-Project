import {Injectable} from '@angular/core';
import {AccountsService} from '@core/services/accounts/accounts.service';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {CreateGoogleAnalyticsImport, FetchGAAccounts, FetchGADataSources, FetchGAProfiles, FetchGAProperties, FilterGAProfiles, InitializeGAImport, InitializeGAImportConnectorConfig, RemoveGoogleAnalyticsImport, ResetGAImportForm, StreamGoogleAccounts, StreamGoogleAnalyticsImports} from '@store/google-analytics/google-analytics.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable, of} from 'rxjs';
import {catchError, filter, first, map, switchMap, tap} from 'rxjs/operators';
import {dayMinutes, timeZoneOffset} from '../../../../../shared/utils/date/date';
import {ProviderAccountModel} from '../../../../../shared/types/account';
import {OrganizationModel} from '../../../../../shared/types/organization';
import {GAAccount, GAAccountProperty, GADataSource, GAProfile} from '../../../../../shared/interfaces/google-analytics.interface';
import {GoogleAnalyticsService} from '@core/services/google-analytics/google-analytics.service';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {ConfigItem} from '../../../../../shared/types/connector';
import {GoogleAnalyticsImportModel} from '../../../../../shared/types/import';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {OrganizationsService} from '@core/services/organizations/organizations.service';

export interface GoogleAnalyticsImportStateModel {
  settingsForm: {
    model: Partial<GoogleAnalyticsImportModel>;
    dirty: boolean;
    status: string;
    errors: {}
  },
  gaAccounts: GAAccount[];
  gaProperties: GAAccountProperty[];
  gaDataSources: GADataSource[];
  gaProfiles: GAProfile[];
  gaFilteredProfiles: GAProfile[];
  connectorConfig: ConfigItem[];
}

export interface GoogleAnalyticsStateModel {
  isAccountsInitialized: boolean;
  accounts: ProviderAccountModel[];
  isImportsInitialized: boolean;
  imports: GoogleAnalyticsImportModel[];

  isImportInitialized: boolean;
  import: GoogleAnalyticsImportStateModel
}

let sixAMLocal = 6 * 60 - timeZoneOffset;
sixAMLocal = sixAMLocal > 0 ? sixAMLocal : sixAMLocal + dayMinutes;

const initialImport: GoogleAnalyticsImportStateModel = {
  settingsForm: {
    model: {
      account: null,
      ga: {
        accountId: null,
        webPropertyId: null,
        dataSourceId: null,
        profileId: null
      },
      connector: {
        type: null,
        accountId: null,
        config: {
          nothing: null // For validation
        }
      },
      settings: {
        timeOffset: sixAMLocal,
        defaultSource: '',
        defaultMedium: 'cpc'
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
  isAccountsInitialized: false,
  accounts: [],
  isImportsInitialized: false,
  imports: [],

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
              private organizationsService: OrganizationsService,
              private httpErrorsService: HttpErrorsService,
              private gaService: GoogleAnalyticsService,
              private connectorsService: ConnectorsService) {
    //
  }

  /**
   * On initializing ConnectorsProvidersState
   */
  ngxsOnInit({dispatch}: StateContext<GoogleAnalyticsStateModel>) {
    dispatch([
      StreamGoogleAccounts,
      StreamGoogleAnalyticsImports
    ]);
  }

  @Action(StreamGoogleAnalyticsImports)
  streamGoogleAnalyticsImports({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>) {
    return this.organization$.pipe(
      tap(organizationId => patchState({isImportsInitialized: false, imports: []})),
      filter(Boolean),
      map((organization: OrganizationModel) => organization.id),
      switchMap(organizationId => this.gaService.listImports(organizationId)),
      tap(imports => patchState({
        isImportsInitialized: true,
        imports
      })),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(StreamGoogleAccounts)
  streamGoogleAccounts({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>) {
    return this.organization$.pipe(
      tap(connectionIds => patchState({isAccountsInitialized: false, accounts: []})),
      filter(Boolean),
      map((organization: OrganizationModel) => Array.from(organization.connections.values())),
      map(connections => connections.filter(c => c.type === 'google').map(c => c.id)),
      switchMap(connectionIds => this.accountsService.list(connectionIds)),
      tap(accounts => patchState({
        isAccountsInitialized: true,
        accounts
      })),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(InitializeGAImport)
  initImport({dispatch, getState, patchState}: StateContext<GoogleAnalyticsStateModel>, {importId}: InitializeGAImport) {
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

  @Action(ResetGAImportForm)
  resetGAImportForm({patchState}: StateContext<GoogleAnalyticsStateModel>) {
    patchState({isImportInitialized: false, import: initialState.import});
  }

  @Action(FetchGAAccounts)
  fetchGAAccounts({patchState, getState, dispatch}: StateContext<GoogleAnalyticsStateModel>, {accountId}: FetchGAAccounts) {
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
      catchError(e => dispatch(new DisplayError(this.httpErrorsService.translateError(e))))
    );
  }


  @Action(FetchGADataSources)
  fetchGADataSources({patchState, getState, dispatch}: StateContext<GoogleAnalyticsStateModel>, {gaAccountId, gaWebPropertyId}: FetchGADataSources) {
    const accountId = getState().import.settingsForm.model.account;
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
      catchError(e => dispatch(new DisplayError(this.httpErrorsService.translateError(e))))
    );
  }

  @Action(FetchGAProfiles)
  fetchGAProfiles({patchState, getState, dispatch}: StateContext<GoogleAnalyticsStateModel>, {gaAccountId, gaWebPropertyId}: FetchGAProfiles) {
    const accountId = getState().import.settingsForm.model.account;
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
      catchError(e => dispatch(new DisplayError(this.httpErrorsService.translateError(e))))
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
    dispatch(new StartLoading());

    let connectorConfig;
    try {
      connectorConfig = await this.connectorsService.getConfig(type, organizationId, accountId);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)))
    } finally {
      dispatch(new StopLoading())
    }
    const gaImport = getState().import;

    return patchState({
      import: {
        ...gaImport,
        connectorConfig
      }
    });
  }

  @Action(CreateGoogleAnalyticsImport)
  async createImport({dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {organizationId}: CreateGoogleAnalyticsImport) {
    dispatch(new StartLoading());

    const form = getState().import.settingsForm.model;

    let gaImport;
    try {
      gaImport = await this.gaService.create(organizationId, form);
    } catch (e) {
      dispatch(new DisplayError(e));
    } finally {
      dispatch(new StopLoading());
    }

    return of(gaImport);
  }

  @Action(RemoveGoogleAnalyticsImport)
  async removeImport({dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>, {importId}: RemoveGoogleAnalyticsImport) {
    return of(this.gaService.removeImport(importId));
  }
}
