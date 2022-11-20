import {Injectable} from '@angular/core';
import {AccountsService} from '@core/services/accounts/accounts.service';
import {Action, NgxsOnInit, Select, State, StateContext} from '@ngxs/store';
import {
  BackfillGoogleAnalyticsImport,
  CreateGoogleAnalyticsImport,
  FetchGAAccounts,
  FetchGADataSources,
  FetchGAProfiles,
  FetchGAProperties,
  FilterGAProfiles,
  InitializeGAImport,
  InitializeGAImportConnectorConfig,
  RemoveGoogleAnalyticsImport,
  ResetGAImportForm,
  SetImportFilter,
  StreamGoogleAccounts,
  StreamGoogleAnalyticsImports,
  UpdateGoogleAnalyticsImport,
} from '@store/google-analytics/google-analytics.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable, of} from 'rxjs';
import {catchError, delay, distinctUntilChanged, filter, first, map, switchMap, tap} from 'rxjs/operators';
import {dayMinutes, timeZoneOffset} from '@pma/shared/utils/date/date';
import {ProviderAccountModel} from '@pma/shared/types/account';
import {OrganizationModel} from '@pma/shared/types/organization';
import {GAAccount, GAAccountProperty, GADataSource, GAProfile} from '@pma/shared/interfaces/google-analytics.interface';
import {GoogleAnalyticsService} from '@core/services/google-analytics/google-analytics.service';
import {ConnectorsService} from '@core/services/connectors/connectors.service';
import {DisplayError, StartLoading, StopLoading} from '@store/app/app.actions';
import {ConfigItem} from '@pma/shared/types/connector';
import {GoogleAnalyticsImportModel} from '@pma/shared/types/import';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {OrganizationsService} from '@core/services/organizations/organizations.service';
import {cloneDeep} from 'lodash';
import {patch} from '@ngxs/store/operators';

export interface GoogleAnalyticsImportStateModel {
  settingsForm: {
    model: Partial<GoogleAnalyticsImportModel>;
    dirty: boolean;
    status: string;
    errors: {};
  };
  gaAccounts: GAAccount[];
  gaProperties: GAAccountProperty[];
  gaDataSources: GADataSource[];
  gaProfiles: GAProfile[];
  gaFilteredProfiles: GAProfile[];
  connectorConfig: ConfigItem[];
  connectorFilter: string;
}

export interface GoogleAnalyticsStateModel {
  isAccountsInitialized: boolean;
  accounts: ProviderAccountModel[];
  isImportsInitialized: boolean;
  imports: GoogleAnalyticsImportModel[];

  isImportInitialized: boolean;
  import: GoogleAnalyticsImportStateModel;
}

let sixAMLocal = 6 * 60 + timeZoneOffset;
sixAMLocal = sixAMLocal > 0 ? sixAMLocal : sixAMLocal + dayMinutes;

const initialImport: GoogleAnalyticsImportStateModel = {
  settingsForm: {
    model: {
      account: null,
      ga: {
        accountId: null,
        webPropertyId: null,
        dataSourceId: null,
        profileId: null,
      },
      connector: {
        type: null,
        accountId: null,
        config: {
          nothing: null, // For validation
        },
        filter: null,
      },
      settings: {
        timeOffset: sixAMLocal,
        defaultSource: '',
        defaultMedium: 'cpc',
      },
    },
    dirty: false,
    status: '',
    errors: {},
  },
  gaAccounts: undefined,
  gaProperties: undefined,
  gaDataSources: undefined,
  gaProfiles: undefined,
  gaFilteredProfiles: undefined,
  connectorConfig: undefined,
  connectorFilter: '{}',
};

const initialState: GoogleAnalyticsStateModel = {
  isAccountsInitialized: false,
  accounts: [],
  isImportsInitialized: false,
  imports: [],

  isImportInitialized: false,
  import: initialImport,
};

@Injectable()
@State<GoogleAnalyticsStateModel>({
  name: 'googleAnalytics',
  defaults: initialState,
})
export class GoogleAnalyticsState implements NgxsOnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;

  constructor(
    private accountsService: AccountsService,
    private organizationsService: OrganizationsService,
    private httpErrorsService: HttpErrorsService,
    private gaService: GoogleAnalyticsService,
    private connectorsService: ConnectorsService
  ) {}

  /**
   * On initializing ConnectorsProvidersState
   */
  ngxsOnInit({dispatch}: StateContext<GoogleAnalyticsStateModel>) {
    dispatch([StreamGoogleAccounts, StreamGoogleAnalyticsImports]);
  }

  @Action(StreamGoogleAnalyticsImports)
  streamGoogleAnalyticsImports({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>) {
    return this.organization$.pipe(
      map((organization: OrganizationModel) => (organization ? organization.id : null)),
      distinctUntilChanged(),
      tap(() => patchState({isImportsInitialized: false, imports: []})),
      filter(Boolean),
      switchMap((organizationId: string) => this.gaService.listImports(organizationId)),
      tap(imports =>
        patchState({
          isImportsInitialized: true,
          imports,
        })
      ),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(StreamGoogleAccounts)
  streamGoogleAccounts({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>) {
    return this.organization$.pipe(
      tap(() => patchState({isAccountsInitialized: false, accounts: []})),
      filter(Boolean),
      map((organization: OrganizationModel) => Array.from(organization.connections.values())),
      map(connections => connections.filter(c => c.type === 'google').map(c => c.id)),
      switchMap(connectionIds => this.accountsService.list(connectionIds)),
      tap(accounts =>
        patchState({
          isAccountsInitialized: true,
          accounts,
        })
      ),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(InitializeGAImport)
  initImport(
    {dispatch, getState, patchState}: StateContext<GoogleAnalyticsStateModel>,
    {importId}: InitializeGAImport
  ) {
    patchState({isImportInitialized: false, import: initialState.import});

    const updateImport = (imp, isInitialized = false) => {
      const importSettings = {...getState().import};
      importSettings.settingsForm = {...importSettings.settingsForm, model: imp};
      // console.log('Import to edit:', imp);
      importSettings.connectorFilter = imp.connector.filter ? imp.connector.filter : '{}';
      patchState({isImportInitialized: isInitialized, import: importSettings});
    };

    if (importId) {
      return this.googleAnalytics$.pipe(
        filter(ga => ga.isImportsInitialized),
        first(),
        map(({imports}) => imports.find(imp => imp.id === importId)),
        tap(imp => {
          if (!imp) {
            throw new Error('Import not found');
          }
        }),
        tap(imp => updateImport(imp, false)),
        switchMap((imp: GoogleAnalyticsImportModel) => {
          return this.googleAnalytics$.pipe(
            filter(ga => Boolean(ga.import.connectorConfig)),
            first(),
            delay(100), // Need this delay to be the last listener
            tap(() => updateImport(imp, true))
          );
        }),
        catchError(e => dispatch(new DisplayError(e)))
      );
    } else {
      patchState({
        isImportInitialized: true,
        import: initialImport,
      });
      return of();
    }
  }

  @Action(ResetGAImportForm)
  resetGAImportForm({patchState}: StateContext<GoogleAnalyticsStateModel>) {
    patchState({isImportInitialized: false, import: initialState.import});
  }

  @Action(FetchGAAccounts)
  fetchGAAccounts(
    {patchState, getState, dispatch}: StateContext<GoogleAnalyticsStateModel>,
    {accountId}: FetchGAAccounts
  ) {
    const patchAccounts = gaAccounts => patchState({import: {...getState().import, gaAccounts}});

    patchAccounts(initialImport.gaAccounts);

    return this.organization$.pipe(
      filter(Boolean),
      first(),
      switchMap((organization: OrganizationModel) => this.gaService.getAccounts(organization.id, accountId)),
      tap((gaAccounts: GAAccount[]) => patchAccounts(gaAccounts)),
      catchError(e => dispatch(new DisplayError(this.httpErrorsService.translateError(e))))
    );
  }

  @Action(FetchGADataSources)
  fetchGADataSources(ctx: StateContext<GoogleAnalyticsStateModel>, {gaAccountId, gaWebPropertyId}: FetchGADataSources) {
    const patchDataSources = gaDataSources => {
      if (gaDataSources) {
        gaDataSources = gaDataSources.filter(source => source.type === 'COST');
      }
      ctx.setState(
        patch({
          import: patch({gaDataSources}),
        })
      );
    };

    patchDataSources(initialImport.gaDataSources);

    const accountId = ctx.getState().import.settingsForm.model.account;
    return this.organization$.pipe(
      filter(Boolean),
      first(),
      switchMap((organization: OrganizationModel) =>
        this.gaService.getDataSources(organization.id, accountId, gaAccountId, gaWebPropertyId)
      ),
      tap((gaDataSources: GADataSource[]) => patchDataSources(gaDataSources)),
      catchError(e => ctx.dispatch(new DisplayError(this.httpErrorsService.translateError(e))))
    );
  }

  @Action(FetchGAProfiles)
  fetchGAProfiles(ctx: StateContext<GoogleAnalyticsStateModel>, {gaAccountId, gaWebPropertyId}: FetchGAProfiles) {
    const patchProfiles = gaProfiles => {
      ctx.setState(
        patch({
          import: patch({
            gaProfiles,
            gaFilteredProfiles: initialImport.gaFilteredProfiles,
          }),
        })
      );
    };

    patchProfiles(initialImport.gaProfiles);

    const accountId = ctx.getState().import.settingsForm.model.account;
    return this.organization$.pipe(
      filter(Boolean),
      first(),
      switchMap((organization: OrganizationModel) =>
        this.gaService.getProfiles(organization.id, accountId, gaAccountId, gaWebPropertyId)
      ),
      tap((gaProfiles: GAProfile[]) => patchProfiles(gaProfiles)),
      catchError(e => ctx.dispatch(new DisplayError(this.httpErrorsService.translateError(e))))
    );
  }

  @Action(FetchGAProperties)
  fetchGAAccountProperties(ctx: StateContext<GoogleAnalyticsStateModel>, {gaAccountId}: FetchGAProperties) {
    const patchProperties = gaProperties => ctx.patchState({import: {...ctx.getState().import, gaProperties}});

    patchProperties(initialImport.gaProperties);

    // Also clear profiles and data sources because they depend on the property
    ctx.setState(
      patch({
        import: patch({
          gaProfiles: initialImport.gaProfiles,
          gaFilteredProfiles: initialImport.gaFilteredProfiles,
          gaDataSources: initialImport.gaDataSources,
        }),
      })
    );

    return this.googleAnalytics$.pipe(
      filter((ga: GoogleAnalyticsStateModel) => Boolean(ga.import.gaAccounts)),
      first(),
      tap((ga: GoogleAnalyticsStateModel) =>
        patchProperties(ga.import.gaAccounts.find(({id}) => id === gaAccountId).properties)
      )
    );
  }

  @Action(FilterGAProfiles)
  filterGAProfiles(
    {patchState, getState}: StateContext<GoogleAnalyticsStateModel>,
    {gaDataSourceId}: FilterGAProfiles
  ) {
    const patchFilteredProfiles = gaFilteredProfiles =>
      patchState({
        import: {
          ...getState().import,
          gaFilteredProfiles,
        },
      });

    patchFilteredProfiles(initialImport.gaFilteredProfiles);

    return this.googleAnalytics$.pipe(
      filter((ga: GoogleAnalyticsStateModel) => Boolean(ga.import.gaDataSources && ga.import.gaProfiles)),
      first(),
      tap((ga: GoogleAnalyticsStateModel) => {
        const dataSource = ga.import.gaDataSources.find(({id}) => id === gaDataSourceId);
        const profiles = new Set(dataSource.profiles);

        const gaFilteredProfiles = ga.import.gaProfiles.filter(({id}) => profiles.has(id));

        return patchFilteredProfiles(gaFilteredProfiles);
      })
    );
  }

  @Action(InitializeGAImportConnectorConfig)
  async initImportConnector(
    {dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>,
    {accountId, organizationId}: InitializeGAImportConnectorConfig
  ) {
    dispatch(new StartLoading());

    const type = getState().import.settingsForm.model.connector.type;

    let connectorConfig;
    try {
      connectorConfig = await this.connectorsService.getConfig(type, organizationId, accountId);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    } finally {
      dispatch(new StopLoading());
    }
    const gaImport = getState().import;

    return patchState({
      import: {
        ...gaImport,
        connectorConfig,
      },
    });
  }

  @Action(SetImportFilter)
  async setImportFilter({getState, patchState}: StateContext<GoogleAnalyticsStateModel>, {filters}: SetImportFilter) {
    // console.log('Set import filters', filters);
    const gaImport = getState().import;

    const state = {
      import: {
        ...gaImport,
        connectorFilter: filters.conditionGroups.length > 0 ? JSON.stringify(filters) : '{}',
      },
    };

    return patchState(state);
  }

  @Action(CreateGoogleAnalyticsImport)
  async createImport(
    {dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>,
    {organizationId}: CreateGoogleAnalyticsImport
  ) {
    dispatch(new StartLoading());

    const form = cloneDeep(getState().import.settingsForm.model);
    const connectorFilter = getState().import.connectorFilter;
    form.connector.filter = connectorFilter;
    // console.log('Create import:', form);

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

  @Action(UpdateGoogleAnalyticsImport)
  async updateImport(
    {dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>,
    {importId}: UpdateGoogleAnalyticsImport
  ) {
    dispatch(new StartLoading());

    const form = cloneDeep(getState().import.settingsForm.model);
    const connectorFilter = getState().import.connectorFilter;
    form.connector.filter = connectorFilter;
    console.log('Update import:', form);

    let gaImport;
    try {
      gaImport = await this.gaService.update(importId, form);
    } catch (e) {
      dispatch(new DisplayError(e));
    } finally {
      dispatch(new StopLoading());
    }

    return of(gaImport);
  }

  @Action(RemoveGoogleAnalyticsImport)
  async removeImport(
    {dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>,
    {importId}: RemoveGoogleAnalyticsImport
  ) {
    return of(this.gaService.removeImport(importId));
  }

  @Action(BackfillGoogleAnalyticsImport)
  async backfillImport(
    {dispatch, patchState, getState}: StateContext<GoogleAnalyticsStateModel>,
    {importId, start, end}: BackfillGoogleAnalyticsImport
  ) {
    dispatch(StartLoading);

    let backfill;
    try {
      backfill = await this.gaService.backfillImport(importId, start, end);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }

    dispatch(StopLoading);

    return of(backfill);
  }
}
