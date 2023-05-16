import {GoogleAPIClient} from './google.helper';
import {GA4CachedFields, GA4Datetime, GA4Fields, googleAuthenticationConfig} from './google.config';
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
import {Request} from 'express';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';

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
  customDimensions: any[];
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

  forcedCache = new Set<GA4Type>(GA4CachedTypes);
  dontFetch = new Set<GA4Type>(['insights']);

  tablesPriority = [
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
      const requestedProperties = allProperties.filter(({id}: any) => relevantPropertyIds.has(id));

      const customDimensionsSet = new Set();
      requestedProperties.forEach((p: GA4Property) => {
        if (p.customDimensions.length) {
          p.customDimensions.forEach(cd => {
            customDimensionsSet.add(JSON.stringify(cd));
          });
        }
      });

      const allCustomDimensions: any = [];
      Array.from(customDimensionsSet).forEach((cd: any) => {
        allCustomDimensions.push(JSON.parse(cd));
      });

      allCustomDimensions.forEach((cd: any) => {
        const colName = cd.apiName.split('customEvent:')[1];
        schema.push({
          name: colName,
          tables: ['insights'],
          label: readableName(cd.uiName),
          description: cd.description,
          requestColumn: cd.uiName,
          customSql: `TRIM('"' FROM JSON_EXTRACT(\`${this.type}_insights\`.\`custom\`, '$.${colName}')) AS custom_dimension_${cd.uiName}`,
          dataType: 'STRING',
          live: true,
          semantics: {
            conceptType: 'DIMENSION',
            semanticType: 'TEXT',
          },
        });
      });
    }

    return schema;
  }

  async getCustomDimensions(token: Token, propertyId: number) {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.GA4.report);

    const dimensionsFields = (await client.request(`${propertyId}/metadata`, token)).dimensions;
    return dimensionsFields.filter((f: any) => f.customDefinition);
  }

  async accounts(token: Token): Promise<GA4Property[]> {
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
            category: cd.category,
          })))
      )
    );
    return properties;
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.GA4Accounts ?? [];

    const GA4Account = accounts.find(a => a.id === config[this.configMainKey]);
    if (!GA4Account) {
      return super.getConfigName(account, config);
    }

    return `${GA4Account.name} (${GA4Account.id})`;
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    const accounts = await this.accounts(account.token);

    if (Object.keys(accounts).length > 0) {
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

  private getCustomEvents(customDimensions: any[]) {
    const customEventsFields = customDimensions.filter((cd: any) => cd.category === 'Event-scoped Custom Dimension');

    return customEventsFields.map((cef: any) => cef.apiName);
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: GA4ReportDataConfig): Promise<DataResponse> {
    if (!account.GA4Accounts) {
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
        let requestMetrics: string[] = [];
        let datesDimensions: string[] = [];
        let customEventsNames: string[] = [];

        if (!config.fields && GA4CachedTypes.includes(config.type)) {
          requestDimensions = GA4CachedFields[config.type]['dimensions'];
          requestMetrics = GA4CachedFields[config.type]['metrics'];
          datesDimensions = GA4CachedFields[config.type]['datesDimensions'];
        } else {
          if (GA4Property.customDimensions.length) {
            customEventsNames = this.getCustomEvents(GA4Property.customDimensions);
          }
          requestDimensions = subsetFields(GA4Fields['dimensions'], config.fields).concat(customEventsNames);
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

          if (config.type === 'insights' && customEventsNames.length) {
            const custom: any = {};
            for (const [key, value] of Object.entries(fixed)) {
              if (key.includes('customEvent:')) {
                const newKey = key.split('customEvent:')[1];
                custom[newKey] = value;
                delete fixed[key];
              }
            }
            fixed.custom = JSON.stringify(custom);
          }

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
    const accounts = account.GA4Accounts ?? [];
    const configs = accounts.map((a: any) => ({property_id: a.id}));

    const tasks: Dictionary<Omit<GA4ReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }
}
