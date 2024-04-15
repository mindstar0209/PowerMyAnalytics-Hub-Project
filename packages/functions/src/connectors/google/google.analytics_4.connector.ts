import {GoogleAPIClient} from './google.helper';
import {GA4CachedFields, GA4customPrefixes, GA4Datetime, GA4Fields, googleAuthenticationConfig} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '@pma/shared/types/connector';
import {BadRequestError} from '../../utils/errors/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {toShortISO} from '../../../../shared/utils/date/date';
import {flatArrayList, isIterable} from '../../utils/flat-array/flat-array';
import {Request} from 'express';
import {fixKey} from '../../../../shared/utils/fix-keys-name/fix-keys-name';

export type GA4Type =
  | 'insights'
  | 'daily_insights'
  | 'items_insights'
  | 'events_insights'
  | 'geo_insights'
  | 'pages_insights'
  | 'event_by_device_insights'
  | 'traffics_insights'
  | 'landing_pages_insights'
  | 'event_by_hostname_insights'
  | 'campaigns_insights';

const GA4CachedTypes: GA4Type[] = [
  'daily_insights',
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
const GA4LiveTypes: GA4Type[] = ['insights'];

export interface GA4ReportDataConfig extends ReportDataConfig {
  type: GA4Type;
  property_id: string;
}

export interface GA4Property {
  id: string;
  name: string;
  customDimensions: Dictionary;
  customMetrics: Dictionary;
}

export class GA4Connector extends DataConnector<GoogleAccount, GoogleOAuthProvider, GA4ReportDataConfig> {
  title = 'Google Analytics 4';
  wwwConnectorId = 'google-analytics-4';

  logoName = 'google/google_analytics';

  configMainKey = 'property_id';
  isCurrencySupported = true;

  dateRangeSensitive = {
    insights: Infinity,
  };

  dataStudioConfig = {
    sourceNames: ['GOOGLE_ANALYTICS'],
    appsScriptId: '1-4FeZOAHzDIk7agNYeUXYbkZPvAuroH5jjE-Tl6IdwwlgaUhc6WSn1yR',
    deploymentId: 'AKfycbzKL0nojmVAE7JHT5SmXlPE9VEeqx2WyMW6RG-ySiXlY5sVnWatY7FcQGBn38DrlCw',
    templateId: 'c178f93b-032f-4905-aad0-14f1f5f71083',
  };

  dontFetch = new Set<GA4Type>(GA4LiveTypes);

  forcedCache = new Set<GA4Type>(GA4CachedTypes);

  tablesPriority = [
    'daily_insights',
    'landing_pages_insights',
    'items_insights',
    'events_insights',
    'geo_insights',
    'pages_insights',
    'event_by_device_insights',
    'traffics_insights',
    'landing_pages_insights',
    'event_by_hostname_insights',
    'campaigns_insights',
    'insights',
  ];

  reportTypes: GA4Type[] = GA4CachedTypes.concat(GA4LiveTypes);

  constructor() {
    super('google_analytics4', new GoogleOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantPropertyIds = config[this.configMainKey] as Set<string>;

      const allProperties = (req as any).accountSnapshot.get('GA4Accounts') || [];
      const properties = allProperties.filter(({id}: any) => relevantPropertyIds.has(id));
      if (properties.length < relevantPropertyIds.size) {
        throw new BadRequestError('Can not access one or more of these GA4 properties. Please reconnect. | ');
      }

      let customDimensions: Dictionary = {};
      let customMetrics: Dictionary = {};
      properties.forEach((p: GA4Property) => {
        // accumulate properties' custom fields
        if (p.customDimensions) {
          customDimensions = {...customDimensions, ...p.customDimensions};
        }
        if (p.customMetrics) {
          customMetrics = {...customMetrics, ...p.customMetrics};
        }
      });

      const encounteredCustomDimensionsNames = new Set();
      for (const [key, label] of Object.entries(customDimensions)) {
        const name = fixKey(key);
        if (!encounteredCustomDimensionsNames.has(name)) {
          encounteredCustomDimensionsNames.add(name);
          schema.push({
            name,
            tables: ['insights'],
            label,
            description: '',
            requestColumn: name,
            dataType: 'STRING',
            live: true,
            semantics: {
              conceptType: 'DIMENSION',
              semanticType: 'TEXT',
            },
          });
        }
      }

      const encounteredCustomMetricsNames = new Set();
      for (const [key, label] of Object.entries(customMetrics)) {
        const name = fixKey(key);
        if (!encounteredCustomMetricsNames.has(name)) {
          encounteredCustomMetricsNames.add(name);
          schema.push({
            name,
            tables: ['insights'],
            label,
            description: '',
            requestColumn: name,
            dataType: 'NUMBER',
            live: true,
            semantics: {
              conceptType: 'METRIC',
              semanticGroup: 'NUMERIC',
              semanticType: 'NUMBER',
            },
          });
        }
      }
    }

    return schema;
  }

  async getCustomFields(token: Token, propertyId: string) {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.report);

    const customFieldsRes = await client.request(`${propertyId}/metadata`, token);

    const filterCondition = (f: any) => GA4customPrefixes.some(prefix => f.apiName.includes(prefix));

    const customFields: Dictionary = {};
    customFields['dimensions'] = customFieldsRes.dimensions.filter(filterCondition);
    customFields['metrics'] = customFieldsRes.metrics.filter(filterCondition);

    return customFields;
  }

  async accounts(token: Token): Promise<GA4Property[]> {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.main);
    const accounts = await client.request('accountSummaries?pageSize=200', token);

    const properties = flatArrayList(
      (accounts.accountSummaries || []).map((account: any) => {
        return (account.propertySummaries || []).map((property: any) => {
          const propertyId = property.property.split('/')[1];
          return {
            id: propertyId,
            name: `${account.displayName} -> ${property.displayName}`,
          };
        });
      }),
      2
    );

    // collect custom fields only with tasker
    await Promise.allSettled(
      properties.map(async (p: GA4Property) => {
        p.customDimensions = {};
        p.customMetrics = {};
        try {
          const customFields = await this.getCustomFields(token, p.id);
          const customDimensions = customFields.dimensions;
          const customMetrics = customFields.metrics;
          customDimensions.forEach((cd: any) => {
            p.customDimensions[cd.apiName] = cd.uiName;
          });
          customMetrics.forEach((cm: any) => {
            p.customMetrics[cm.apiName] = cm.uiName;
          });
        } catch (error) {
          console.error(`Error fetching custom fields for property ${p.id}:`, error);
        }
      })
    );

    return properties;
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.GA4Accounts ?? [];

    if (!isIterable(accounts)) {
      return super.getConfigName(account, config);
    }

    const GA4Account = accounts.find(a => a.id === config[this.configMainKey]);
    if (!GA4Account) {
      return super.getConfigName(account, config);
    }

    return `${GA4Account.name} (${GA4Account.id})`;
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    let accounts = account.GA4Accounts;
    if (isTasker || !accounts) {
      accounts = await this.accounts(account.token);
      await accountsService.update(this.provider.id(account), {GA4Accounts: accounts});
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Account',
        helpText: 'Select the account you want to report on',
        options: accounts.map(a => ({label: a.name, value: a.id})),
      },
    ];
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: GA4ReportDataConfig): Promise<DataResponse> {
    if (!account.GA4Accounts || !isIterable(account.GA4Accounts)) {
      throw new BadRequestError('Account has no Google Analytics 4 accounts. Please reconnect. | ');
    }

    const GA4Property = account.GA4Accounts.find((a: any) => a.id === config.property_id);
    if (!GA4Property) {
      throw new BadRequestError('Property not found');
    }

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    switch (config.type) {
      case 'insights':
      case 'daily_insights':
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
        let requestedCustomDimensions: string[] = [];
        let requestedCustomMetrics: string[] = [];
        let requestMetrics: string[] = [];
        let datesDimensions: string[] = [];

        if (config.type !== 'insights') {
          requestDimensions = GA4CachedFields[config.type]['dimensions'];
          requestMetrics = GA4CachedFields[config.type]['metrics'];
          datesDimensions = GA4CachedFields[config.type]['datesDimensions'];
        } else {
          if (config.fields && (GA4Property.customDimensions || GA4Property.customMetrics)) {
            const fieldsSet = new Set(config.fields);
            requestedCustomDimensions = Object.keys(GA4Property.customDimensions).filter(key =>
              fieldsSet.has(fixKey(key))
            );
            requestedCustomMetrics = GA4Property.customMetrics
              ? Object.keys(GA4Property.customMetrics).filter(key => fieldsSet.has(fixKey(key)))
              : [];
          }

          requestDimensions = subsetFields(GA4Fields['dimensions'], config.fields).concat(requestedCustomDimensions);
          requestMetrics = subsetFields(GA4Fields['metrics'], config.fields, ['sessions']).concat(
            requestedCustomMetrics
          );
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
          // build dimensions data
          responseDimensions.forEach((d: any, i: any) => (fixed[d] = datum.dimensionValues[i].value));

          // build metrics data
          responseMetrics.forEach((m: any, i: any) => (fixed[m] = parseFloat(datum.metricValues[i].value).toFixed(4)));

          if (requestedCustomDimensions.length || requestedCustomMetrics.length) {
            const custom: Dictionary = {};
            for (const [key, value] of Object.entries(fixed)) {
              if (GA4customPrefixes.some(prefix => key.includes(prefix))) {
                const fixedKey = fixKey(key);
                custom[fixedKey] = value;
                delete fixed[key];
              }
            }

            fixed.custom = JSON.stringify(custom);
          }

          const regex = new RegExp(/^\d{8}$/);
          datesDimensions.map(d => {
            fixed[d] = fixed[d].match(regex) ? client.dateFormatting(fixed[d]) : null;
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

  async formatReportData(data: Dictionary[]) {
    // Expand custom dimensions fields
    return data.map(datum => {
      if (datum.custom) {
        const expanded: any = JSON.parse(datum.custom);

        return {...datum, ...expanded};
      }

      return datum;
    });
  }

  queries(account: GoogleAccount) {
    const accounts = account.GA4Accounts ?? [];

    if (!isIterable(accounts)) {
      console.log('Account is having old structure', account.id);
      return {};
    }

    const configs = accounts.map((a: any) => ({property_id: a.id}));

    const tasks: Dictionary<Omit<GA4ReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }
}
