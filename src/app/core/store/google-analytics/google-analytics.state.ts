import { Injectable } from '@angular/core';
import { AccountsService } from '@core/services/accounts/accounts.service';
import { Action, NgxsOnInit, Select, State, StateContext } from '@ngxs/store';
import {
  InitializeGAImport,
  InitializeGAImportConnector,
  StreamGoogleAccounts
} from '@store/google-analytics/google-analytics.actions';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { filter, map, switchMap, tap } from 'rxjs/operators';
import { dayMinutes, timeZoneOffset } from '../../../../../functions/src/utils/date/date';
import { ProviderAccountModel } from '../../../../../shared/types/account';
import { OrganizationModel, OrganizationModelGoogleAnalyticsImport } from '../../../../../shared/types/organization';

export interface GoogleAnalyticsStateModel {
  isInitialized: boolean;
  accounts: ProviderAccountModel[];
  import: {
    settingsForm: {
      model: Partial<OrganizationModelGoogleAnalyticsImport>;
      dirty: boolean;
      status: string;
      errors: {}
    },
    connectorConfig: any;
  };
}

const initialState: GoogleAnalyticsStateModel = {
  isInitialized: false,
  accounts: [],
  import: {
    settingsForm: {
      model: undefined,
      dirty: false,
      status: '',
      errors: {}
    },
    connectorConfig: undefined
  }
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
    // patchState({
    //   import: undefined
    // });

    if (importId) {
      return this.organization$.pipe(
        tap(organization => {
          const settingsForm = organization.gaImports[importId];
          patchState({import: {settingsForm, connectorConfig: undefined}});
          if (settingsForm) {
            dispatch(new InitializeGAImportConnector(settingsForm.connectorType));
          }
        }),
      );
    } else {
      // patchState({
      //   import: {
      //     settingsForm: {
      //       model: {
      //         connectorType: undefined,
      //         connectorQuery: {},
      //         timeOffset: sixAMLocal,
      //         ga: {
      //           accountId: undefined,
      //           propertyId: undefined,
      //           dataSourceId: undefined,
      //           profileId: undefined
      //         },
      //         defaultValues: {
      //           source: '',
      //           medium: 'cpc'
      //         }
      //       },
      //       status
      //     },
      //     connectorConfig: undefined
      //   }
      // });
    }
  }

  @Action(InitializeGAImportConnector)
  initImportConnector({dispatch, patchState}: StateContext<GoogleAnalyticsStateModel>, {type}: InitializeGAImportConnector) {

  }
}
