import {GoogleAPIClient} from './google.helper';
import {GA4CachedFields, GA4Datetime, GA4Fields, googleAuthenticationConfig} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '@pma/shared/types/connector';
import {BadRequestError} from '../../utils/errors/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {toShortISO} from '../../../../shared/utils/date/date';

export type GA4Type =
  | 'insights'
  | 'items_insights'
  | 'events_insights'
  | 'geo_insights'
  | 'pages_insights'
  | 'event_by_device_insights'
  | 'traffics_insights'
  | 'landing_pages_insights'
  | 'event_by_hostname_insights'
  | 'campaigns_insights';

export interface GA4ReportDataConfig extends ReportDataConfig {
  type: GA4Type;
  property_id: string;
}

export class GA4Connector extends DataConnector<GoogleAccount, GoogleOAuthProvider, GA4ReportDataConfig> {
  title = 'Google Analytics 4';
  wwwConnectorId = 'google-analytics-4';

  logoName = 'google/google_analytics';

  configMainKey = 'property_id';

  dateRangeSensitive = {
    insights: Infinity,
  };

  dataStudioConfig = {
    sourceNames: ['GOOGLE_ANALYTICS'],
    appsScriptId: '1-4FeZOAHzDIk7agNYeUXYbkZPvAuroH5jjE-Tl6IdwwlgaUhc6WSn1yR',
    deploymentId: 'AKfycbzKL0nojmVAE7JHT5SmXlPE9VEeqx2WyMW6RG-ySiXlY5sVnWatY7FcQGBn38DrlCw',
    templateId: 'c178f93b-032f-4905-aad0-14f1f5f71083',
  };

  forcedCache = new Set<GA4Type>([
    'items_insights',
    'events_insights',
    'geo_insights',
    'pages_insights',
    'event_by_device_insights',
    'traffics_insights',
    'landing_pages_insights',
    'event_by_hostname_insights',
    'campaigns_insights',
  ]);

  tablesPriority = [
    'landing_pages_insights',
    'items_insights',
    'events_insights',
    'geo_insights',
    'pages_insights',
    'event_by_device_insights',
    'traffics_insights',
    'event_by_hostname_insights',
    'campaigns_insights',
    'insights',
  ];

  reportTypes: GA4Type[] = [
    'insights',
    'items_insights',
    'events_insights',
    'geo_insights',
    'pages_insights',
    'event_by_device_insights',
    'traffics_insights',
    'landing_pages_insights',
    'event_by_hostname_insights',
    'campaigns_insights',
  ];

  constructor() {
    super('google_analytics4', new GoogleOAuthProvider());
    this.init();
  }

  async getCustomDimensions(token: Token, propertyId: number) {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.report);

    const dimensionsFields = (await client.request(`${propertyId}/metadata`, token)).dimensions;
    return dimensionsFields.filter((f: any) => f.customDefinition);
  }

  async accounts(token: Token): Promise<Dictionary<string>> {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.main);
    const data = await client.request('accountSummaries?pageSize=200', token);

    const properties = (data.accountSummaries || [])
      .map((account: any) => {
        return (account.propertySummaries || [])
          .map((property: any) => {
            const propertyId = property.property.split('/')[1];
            return {
              id: propertyId,
              name: `${account.displayName} -> ${property.displayName}`,
            };
          })
          .reduce((a: any, b: any) => a.concat(b), []);
      })
      .reduce((a: any, b: any) => a.concat(b), []);

    await Promise.all(
      properties.map(
        async (p: any) =>
          (p['customDimensions'] = (
            await this.getCustomDimensions(token, p.id)
          ).map((cd: any) => ({
            apiName: cd.apiName,
            uiName: cd.uiName,
            description: cd.description,
            type: cd.type ?? null,
            category: cd.category,
          })))
      )
    );

    return properties;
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
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    const accounts = await this.accounts(account.token);

    // if (Object.keys(accounts).length > 0) {
    //   await accountsService.update(this.provider.id(account), {GA4Accounts: accounts});
    // }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Account',
        helpText: 'Select the account you want to report on',
        options: Object.entries(accounts).map(([key, value]) => ({label: value, value: key})),
      },
    ];
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: GA4ReportDataConfig): Promise<DataResponse> {
    if (!account.GA4Accounts) {
      throw new BadRequestError('Account has no Google Analytics 4 accounts. Please reconnect. | ');
    }

    const GA4Account = account.GA4Accounts[config.property_id];
    if (!GA4Account) {
      throw new BadRequestError('Account not found');
    }

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    switch (config.type) {
      case 'insights':
      case 'items_insights':
      case 'events_insights':
      case 'geo_insights':
      case 'pages_insights':
      case 'event_by_device_insights':
      case 'traffics_insights':
      case 'landing_pages_insights':
      case 'event_by_hostname_insights':
      case 'campaigns_insights':
        let requestDimensions: string[] = [];
        let requestMetrics: string[] = [];
        let datesDimensions: string[] = [];
        if (!config.fields) {
          requestDimensions = GA4CachedFields[config.type]['dimensions'];
          requestMetrics = GA4CachedFields[config.type]['metrics'];
          datesDimensions = GA4CachedFields[config.type]['datesDimensions'];
        } else {
          requestDimensions = subsetFields(GA4Fields['dimensions'], config.fields);
          requestMetrics = subsetFields(GA4Fields['metrics'], config.fields, ['sessions']);
          datesDimensions = subsetFields(GA4Fields['datesDimensions'], config.fields);
        }
        const query = {
          limit: 100000,
          dateRanges: [{startDate: `${start}`, endDate: `${end}`}],
          dimensions: requestDimensions.map((d: string) => ({name: d})),
          metrics: requestMetrics.map((m: string) => ({name: m})),
        };

        const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.report);
        const res = await client.request(`${config.property_id}:runReport`, account.token, query, 'POST');

        // Figure out response dimensions and metrics
        const responseDimensions = res.dimensionHeaders ? res.dimensionHeaders.map((d: any) => d.name) : [];
        const responseMetrics = res.metricHeaders ? res.metricHeaders.map((m: any) => m.name) : [];

        const report = (res.rows || []).map((datum: any) => {
          const fixed: Dictionary = {};
          responseDimensions.forEach((d: any, i: any) => (fixed[d] = datum.dimensionValues[i].value));
          responseMetrics.forEach((m: any, i: any) => (fixed[m] = datum.metricValues[i].value));

          datesDimensions.map(d => {
            fixed[d] = client.dateFormatting(fixed[d]);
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
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }
}
