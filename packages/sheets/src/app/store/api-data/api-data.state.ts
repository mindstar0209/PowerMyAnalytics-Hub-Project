import {Action, Select, State, StateContext} from '@ngxs/store';
import {PMAService} from '../../services/pma.service.interface';
import {
  ClearDataAction,
  GetConfigAction,
  GetConnectorsAction,
  GetOrganizationAccountsAction,
  GetOrganizationsAction,
  GetSchemaAction,
  Login,
  Logout,
  GetFilters,
  UpdateFilter,
  DeleteFilter,
} from './api-data.actions';
import {Injectable, NgZone} from '@angular/core';
import {Observable} from 'rxjs';
import {ReportModel} from '../report/report.state';
import {ReportFilterDocument} from '../../types/report.types';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatSpinner} from '@angular/material/progress-spinner';
import {DUMMY_ACCOUNT_ID} from '@pma/shared/utils/url/url';

export interface APIDataModel {
  connectors: any[];
  organizations: any[];
  accounts: any[] | null;
  config: any[];
  schema: any[];
  loginToken: string;
  reportFilters: ReportFilterDocument[];
}

const connectorSort = [
  'amazon_ads',
  'amazonmws',
  'facebook_ads',
  'facebook_pages',
  'facebook_instagram_ads',
  'facebook_instagram',
  'google_analytics',
  'google_analytics4',
  'google_ads',
  'google_mybusiness',
  'google_searchconsole',
  'google_youtube',
  'linkedin_ads',
  'linkedin_companies',
  'twitter_analytics',
  'shopify',
  'bigcommerce',
  'hubspot',
  'mailchimp',
  'woocommerce',
  'bing',
  'pinterest_ads',
  'pinterest_lifetime',
  'quickbooks',
  'campaignmonitor',
  'stripe',
  'ebay',
  'tiktok',
  'constantcontact',
  'criteo',
  'snapchat',
  'outbrain',
  'walmart',
  'yahoo_gemini',
  'taboola',
  'adroll',
  'paypal',
  'shareasale',
  'quora',
  'perfectaudience',
  'cartstack',
  'sql',
];

@Injectable()
@State<APIDataModel>({
  name: 'data',
  defaults: {
    connectors: [],
    organizations: [],
    accounts: null,
    config: null,
    schema: null,
    loginToken: '',
    reportFilters: [],
  },
})
export class APIDataState {
  @Select(state => state.report) report$: Observable<ReportModel>;

  constructor(
    private pmaService: PMAService,
    private dialog: MatDialog,
    private snackbar: MatSnackBar,
    private ngZone: NgZone
  ) {}

  @Action(GetConnectorsAction)
  async getConnectors({patchState}: StateContext<APIDataModel>) {
    const connectorsAll = await this.pmaService.getConnectors();
    if (!Array.isArray(connectorsAll)) {
      return;
    }

    // Omit unsupported Google connectors and sort connectors by popularity
    const connectorsGoogle = [
      'google_ads',
      'google_mybusiness',
      'google_analytics',
      'google_analytics4',
      'google_searchconsole',
      'google_youtube',
    ];
    const connectors = connectorsAll
      .filter(c => c.provider !== 'google' || connectorsGoogle.findIndex(g => g === c.type) > -1)
      .sort((a, b) => (a.title.toLowerCase() < b.title.toLowerCase() ? -1 : 1));
    // .sort((a, b) => connectorSort.indexOf(a.type) < connectorSort.indexOf(b.type) ? -1 : 1); // Explicit sort order

    // console.log('Connectors all:', connectors);
    // console.log('Connectors filtered:', connectors.map(c => { return {provider: c.provider, type: c.type}} ));
    patchState({connectors});
  }

  @Action(GetOrganizationsAction)
  async getOrganizations({patchState}: StateContext<APIDataModel>) {
    const organizations = await this.pmaService.getOrganizations();
    // console.log('Organizations:', JSON.stringify(organizations));
    patchState({organizations});
  }

  @Action(GetOrganizationAccountsAction)
  async getOrganizationsAccounts(
    {patchState}: StateContext<APIDataModel>,
    {organizationId, connector}: GetOrganizationAccountsAction
  ) {
    patchState({accounts: null});
    const accounts = await this.pmaService.getOrganizationAccounts(organizationId, connector.split('_')[0]);
    // console.log('Accounts:', accounts, typeof accounts);
    accounts.push({displayName: 'Sample Account', isTokenValid: true, id: DUMMY_ACCOUNT_ID});
    patchState({accounts});
  }

  @Action(GetConfigAction)
  async getConfig(
    {getState, patchState}: StateContext<APIDataModel>,
    {connector, connectorApiType, organizationId, accountId}: GetConfigAction
  ) {
    patchState({config: null, schema: null});
    const config = await this.pmaService.getConfig(connector, connectorApiType, organizationId, accountId);
    // console.log('Config:', JSON.stringify(config));
    patchState({config});
  }

  @Action(GetSchemaAction)
  async getSchema(
    {getState, patchState}: StateContext<APIDataModel>,
    {connector, connectorApiType, organizationId, accountId, config}: GetSchemaAction
  ) {
    patchState({schema: null});
    const schema = await this.pmaService.getSchema(connector, connectorApiType, organizationId, accountId, config);
    // console.log('Schema:', JSON.stringify(schema));
    patchState({schema});
  }

  @Action(ClearDataAction)
  clearData({patchState}: StateContext<APIDataModel>) {
    // Clear API data except connectors and organizations

    patchState({
      accounts: null,
      config: null,
      schema: null,
    });
  }

  @Action(Login)
  async doLogin({patchState}: StateContext<APIDataModel>) {
    const token = await this.pmaService.authSignIn();
    const loginToken = token.access_token || token; // Excel or sheets
    patchState({loginToken});
  }

  @Action(Logout)
  async doLogout({patchState}: StateContext<APIDataModel>) {
    const loginToken = '';
    patchState({loginToken});
  }

  @Action(GetFilters)
  async getFilters({patchState}: StateContext<APIDataModel>) {
    const reportFilters = await this.pmaService.getFilters();
    patchState({reportFilters});
  }

  @Action(UpdateFilter)
  async updateFilter(
    {dispatch}: StateContext<APIDataModel>,
    {filterName, filterJson, organizationId, connector}: UpdateFilter
  ) {
    this.ngZone.run(async () => {
      // The dialog won't close when created outside of the Angular zone
      let message = '';
      const dialogRef = this.dialog.open(MatSpinner, {disableClose: true});

      try {
        // Update/create report filter by name, then update list of filters
        await this.pmaService.updateReportFilter(filterName, filterJson, organizationId, connector);
        dispatch(GetFilters);
        message = 'Filter template saved';
      } catch (e) {
        console.log(e);
        message = 'Failed to save filter template';
      } finally {
        dialogRef.close();
      }

      this.snackbar.open(message, null, {duration: 2000, verticalPosition: 'top'});
    });
  }

  @Action(DeleteFilter)
  async deleteFilter({dispatch}: StateContext<APIDataModel>, {filterId, organizationId}: DeleteFilter) {
    this.ngZone.run(async () => {
      // The dialog won't close when created outside of the Angular zone
      let message = '';
      const dialogRef = this.dialog.open(MatSpinner, {disableClose: true});

      try {
        // Delete report filter by name, then update list of filters
        await this.pmaService.deleteReportFilter(filterId, organizationId);
        dispatch(GetFilters);
        message = 'Filter template deleted';
      } catch (e) {
        console.log(e);
        message = 'Failed to delete filter template';
      } finally {
        dialogRef.close();
      }

      this.snackbar.open(message, null, {duration: 2000, verticalPosition: 'top'});
    });
  }
}
