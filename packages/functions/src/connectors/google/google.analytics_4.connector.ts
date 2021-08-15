import {GoogleAPIClient} from './google.helper';
import {GA4Datetime, GA4Fields, googleAuthenticationConfig} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {BadRequestError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {toShortISO} from '../../../../shared/utils/date/date';

export type GA4Type = 'insights';

export interface GA4ReportDataConfig extends ReportDataConfig {
  type: GA4Type;
  property_id: string;
}

export class GA4Connector extends DataConnector<GoogleAccount, GoogleOAuthProvider, GA4ReportDataConfig> {
  title = 'Google Analytics 4';
  wwwConnectorId = 'google-analytics-4';

  logoName = 'google/google_analytics';

  configMainKey = 'property_id';

  dontFetch = new Set<GA4Type>(['insights']);

  dateRangeSensitive = {
    insights: Infinity,
  };

  dataStudioConfig = {
    sourceName: 'GOOGLE_ANALYTICS',
    appsScriptId: '1-4FeZOAHzDIk7agNYeUXYbkZPvAuroH5jjE-Tl6IdwwlgaUhc6WSn1yR',
    deploymentId: 'AKfycbzKL0nojmVAE7JHT5SmXlPE9VEeqx2WyMW6RG-ySiXlY5sVnWatY7FcQGBn38DrlCw',
    templateId: 'c178f93b-032f-4905-aad0-14f1f5f71083'
  };

  reportTypes: GA4Type[] = ['insights'];

  constructor() {
    super('google_analytics4', new GoogleOAuthProvider());
    this.init();
  }

  async accounts(token: Token): Promise<Dictionary<string>> {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.main);
    const data = await client.request('accountSummaries?pageSize=200', token);

    const accounts: Dictionary<string> = {};
    (data.accountSummaries || []).forEach((account: any) => {
      (account.propertySummaries || []).forEach((property: any) => {
        const propertyId = property.property.split('/')[1];
        accounts[propertyId] = `${account.displayName} -> ${property.displayName}`;
      });
    });

    return accounts;
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.GA4Accounts || {};

    const accountId = config[this.configMainKey];
    const accountName = accounts[accountId];
    if (!accountName) {
      return super.getConfigName(account, config);
    }

    return `${accountName} (${accountId})`;
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    if (account.token.scope.indexOf('https://www.googleapis.com/auth/analytics.edit') === -1) {
      throw new BadRequestError('This Google account is missing Google Analytics permissions. Please go to https://hub.powermyanalytics.com/organizations/?provider=google and "Add Account" again.');
    }

    const accounts = await this.accounts(account.token);

    if (Object.keys(accounts).length > 0) {
      await accountsService.update(this.provider.id(account), {GA4Accounts: accounts});
    }

    return [{
      type: 'SELECT_MULTIPLE',
      name: this.configMainKey,
      displayName: 'Account',
      helpText: 'Select the account you want to report on',
      options: Object.entries(accounts).map(([key, value]) => ({label: value, value: key}))
    }];
  }

  // YYYYMMDD --> YYYY-MM-DD
  // YYYYMMDDHH --> YYYY-MM-DD-HH
  dateFormatting(date: string) {
    let strDate = date.slice(0, 4) + '-' + date.slice(4, 6) + '-' + date.slice(6, 8); // date
    if(date.length > 8) {
      strDate += ` ${date.slice(8, 10)}:00:00`; // datetime
    }
    return strDate;
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: GA4ReportDataConfig): Promise<DataResponse> {
    if (!account.GA4Accounts) {
      throw new BadRequestError('Account has no Google Analytics 4 accounts');
    }

    const GA4Account = account.GA4Accounts[config.property_id];
    if (!GA4Account) {
      throw new BadRequestError('Account not found');
    }

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    switch (config.type) {
      case 'insights':  // live only
        const requestDimensions = subsetFields(GA4Fields['dimensions'], config.fields);
        const requestMetrics = subsetFields(GA4Fields['metrics'], config.fields, ['sessions']);
        const datesDimensions = subsetFields(GA4Fields['datesDimensions'], config.fields);

        const query = {
          limit: 100000,
          dateRanges: [{startDate: `${start}`, endDate: `${end}`}],
          dimensions: requestDimensions.map((d: string) => ({name: d})),
          metrics: requestMetrics.map((m: string) => ({name: m}))
        };

        const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.report);
        const res = await client.request(`${config.property_id}:runReport`, account.token, query, 'POST');

        // Figure out response dimensions and metrics
        const responseDimensions = res.dimensionHeaders ? res.dimensionHeaders.map((d: any) => d.name) : [];
        const responseMetrics = res.metricHeaders.map((m: any) => m.name);

        const report = (res.rows || []).map((datum: any) => {
          const fixed: Dictionary = {};
          responseDimensions.forEach((d: any, i: any) => fixed[d] = datum.dimensionValues[i].value);
          responseMetrics.forEach((m: any, i: any) => fixed[m] = datum.metricValues[i].value);

          datesDimensions.map(d => {
            fixed[d] = this.dateFormatting(fixed[d]);
          });
          fixed.date = fixed.date ? fixed.date : start;

          // change datetime fields names to the date time we create in schema
          const datetimeFields = subsetFields(requestDimensions, Object.keys(GA4Datetime));
          datetimeFields.forEach(d => {
            fixed[GA4Datetime[d]] = fixed[d];
            delete fixed[d];
          });

          return fixed;
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: GoogleAccount) {
    const accounts = account.GA4Accounts || {};

    const configs = Object.keys(accounts).map(a => ({property_id: a}));

    const tasks: Dictionary<Omit<GA4ReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
