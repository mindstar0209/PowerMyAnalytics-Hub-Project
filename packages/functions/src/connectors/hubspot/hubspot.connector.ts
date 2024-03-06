import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {HubSpotAccount, HubSpotOAuthProvider} from './hubspot.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Request} from 'express';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {
  HubSpotDefaultProperties,
  HubSpotForecastCategory,
  HubspotPropertiesIdPref,
  HubspotPropertiesSearchLastModifiedDate,
  HubspotPropertiesTypes,
  HubspotRoundingFields,
  HubSpotTrafficSource,
} from './hubspot.config';
import {Task} from '../../background/tasker/tasker';
import {accountsService} from '../../services';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';

export type HubSpotType =
  | 'lists'
  | 'emails_stats'
  | 'sources'
  | 'landing_pages'
  | 'geo'
  | 'utm_campaign'
  | 'utm_source'
  | 'utm_medium'
  | 'utm_content'
  | 'utm_term'
  | 'forms'
  | 'forms_daily'
  | 'pages'
  | 'contacts'
  | 'companies'
  | 'deals'
  | 'tickets'
  | 'posts'
  | 'landing_pages_dimensions'
  | 'line_items';

export interface HubSpotReportDataConfig extends ReportDataConfig {
  type: HubSpotType;
  page?: any;
  filter?: 'created' | 'modified';
}

export interface HubSpotCustomProperty {
  description: string;
  label: string;
  name: string;
  type: string;
}

export interface HubSpotCustomObject {
  id: string;
  name: string;
  searchableProperties: string[];
  properties: HubSpotCustomProperty[];
}

export class HubSpotConnector extends DataConnector<HubSpotAccount, HubSpotOAuthProvider> {
  lifetimeReporting: any = {
    lists: ['date', ['list_id']],
    emails_stats: ['date', ['reportId']],
    geo: ['date', ['country']],
    posts: ['date', ['post_id']],
    // no live requests in Search reports, because of the calls limit - "You have reached your secondly limit"
    contacts: ['createdate', ['hs_object_id']],
    companies: ['createdate', ['company_hs_object_id']],
    deals: ['createdate', ['deal_hs_object_id']],
    tickets: ['createdate', ['ticket_hs_object_id']],
    line_items: ['createdate', ['line_item_hs_object_id']],
  };

  noOverride = new Set(['deals', 'tickets', 'line_items']); // do not delete by date range, replace by key. for updated entities.
  dontFetch = new Set<HubSpotType>([
    'utm_campaign',
    'utm_source',
    'utm_medium',
    'utm_content',
    'utm_term',
    'forms',
    'forms_daily',
    'pages',
    'landing_pages',
  ]);
  dateRangeSensitive = {
    utm_campaign: Infinity, // total by date range. don't split.
    utm_source: Infinity,
    utm_medium: Infinity,
    utm_content: Infinity,
    utm_term: Infinity,
    forms: Infinity,
    forms_daily: 490, // the results are limited to 500 time points (days)
    landing_pages: Infinity,
    pages: Infinity,
    contacts: Infinity,
    companies: Infinity,
  };

  dateRangeExclusive = new Set<HubSpotType>(['deals', 'tickets', 'line_items']);
  dateRangeInvariant = new Set<HubSpotType>(['landing_pages_dimensions']);
  interpolationIgnoreTypes = new Set<HubSpotType>(['contacts', 'companies', 'deals', 'tickets']);

  tablesPriority: HubSpotType[] = ['sources', 'forms_daily'];
  tablesJoin = {
    landing_pages: {
      landing_pages_dimensions: {
        isUnique: true,
        keys: ['landing_page_id'],
      },
    },
    contacts: {
      companies: {
        isUnique: true,
        keys: ['company_hs_object_id'],
      },
    },
    line_items: {
      deals: {
        isUnique: true,
        keys: ['deal_hs_object_id'],
      },
    },
  };

  datesConfig = {
    contacts: {
      displayName: 'Contacts dates based on',
      options: [
        {label: 'Create Date', value: 'createdate'},
        {label: 'Lifecycle Stage Lead Date', value: 'hs_lifecyclestage_lead_date'},
        {
          label: 'Lifecycle Stage Marketing Qualified Lead Date',
          value: 'hs_lifecyclestage_marketingqualifiedlead_date',
        },
        {label: 'Lifecycle Stage Opportunity Date', value: 'hs_lifecyclestage_opportunity_date'},
        {label: 'Lifecycle Stage Sales Qualified Lead Date', value: 'hs_lifecyclestage_salesqualifiedlead_date'},
        {label: 'Lifecycle Stage Evangelist Date', value: 'hs_lifecyclestage_evangelist_date'},
        {label: 'Lifecycle Stage Customer Date', value: 'hs_lifecyclestage_customer_date'},
        {label: 'Lifecycle Stage Subscriber Date', value: 'hs_lifecyclestage_subscriber_date'},
        {label: 'Lifecycle Stage Other Date', value: 'hs_lifecyclestage_other_date'},
        {label: 'First Conversion Date', value: 'first_conversion_date'},
        {label: 'Recent Conversion Date', value: 'recent_conversion_date'},
      ],
    },
    deals: {
      displayName: 'Deals dates based on',
      options: [
        {label: 'Create Date', value: 'createdate'},
        {label: 'Last Modified Date', value: 'hs_lastmodifieddate'},
        {label: 'Closed Date', value: 'closedate'},
      ],
    },
  };

  tasksManagementParallelCounter = 4;

  dataStudioConfig = {
    appsScriptId: '1cjLWwVnL0VrEB8ZgNdaAH4nK1Oa1Jz5i-NN4_j_Ns_MXiybG4z5fbnYE',
    deploymentId: 'AKfycbxChM73nXmLYWEIk5QcfLY-tKlmYtBo0xOGTHumDhx6c7wANjiwxoVF1cXn3wxV_V64',
    templateId: '31cec506-7bfa-4ec8-9dbb-7c81927304b9',
  };

  reportTypes: HubSpotType[] = [
    'lists',
    'emails_stats',
    'sources',
    'landing_pages',
    'geo',
    'utm_campaign',
    'utm_source',
    'utm_medium',
    'utm_content',
    'utm_term',
    'forms',
    'forms_daily',
    'pages',
    'contacts',
    'companies',
    'deals',
    'tickets',
    'posts',
    'landing_pages_dimensions',
    'line_items',
  ];

  constructor() {
    super('hubspot', new HubSpotOAuthProvider());
    this.init();
  }

  semantics(type: string) {
    switch (type) {
      case 'date':
      case 'datetime':
        return {
          dataType: 'STRING',
          semantics: {
            conceptType: 'DIMENSION',
            semanticGroup: 'DATETIME',
            semanticType: 'YEAR_MONTH_DAY',
          },
        };
      case 'number':
        return {
          dataType: 'NUMBER',
          semantics: {
            conceptType: 'METRIC',
            semanticGroup: 'NUMERIC',
            semanticType: 'NUMBER',
          },
        };
      default:
        return {
          dataType: 'STRING',
          semantics: {
            conceptType: 'DIMENSION',
            semanticType: 'TEXT',
          },
        };
    }
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const customProperties: Dictionary<HubSpotCustomProperty[]> =
        (req as any).accountSnapshot.get('customproperties') || [];

      Object.keys(HubspotPropertiesTypes).forEach(type => {
        // Custom properties
        (customProperties[type] || []).forEach(property => {
          const colNameType = type === 'contacts' ? '' : type; // preserve "contacts" custom fields names
          const colName = 'custom_property_' + colNameType + '_' + property.name;

          const semantics = this.semantics(property.type);

          schema.push({
            name: colName,
            tables: [type],
            label: `${property.label} (${readableName(type)})`,
            description: property.description,
            requestColumn: colName,
            customSql: `TRIM('"' FROM JSON_EXTRACT(\`${this.type}_${type}\`.\`custom\`, '$.${property.name}')) AS ${colName}`,
            dataType: semantics.dataType,
            semantics: semantics.semantics as any,
          });
        });
      });

      // custom objects
      const customObjects: Dictionary<HubSpotCustomObject> = (req as any).accountSnapshot.get('customObjects') || {};
      const customObjectsTables = Object.keys(customObjects);

      if (customObjectsTables.length) {
        customObjectsTables.forEach(t => {
          const customObject = customObjects[t];

          const table = customObject.name;
          customObject.properties.forEach(property => {
            const colName = `${t}_${property.name}`;

            const semantics = this.semantics(property.type);

            schema.push({
              name: colName,
              tables: [t],
              label: `${property.label} (${table})`,
              description: property.description,
              requestColumn: colName,
              dataType: semantics.dataType,
              semantics: semantics.semantics as any,
              live: true,
            });
          });
        });

        // add custom objects tables to the "date" field and other common fields
        const commonFields = [
          'date',
          'dataFreshness',
          'hubspot_owner',

          // TODO v4 - do this differently - override db columns, add custom tables to date
          'year',
          'year_quarter',
          'month',
          'year_week',
          'quarter',
          'month_only',
          'week',
          'month_day',
          'day_of_week',
          'day_of_month',
          'date_actual',
          'hour',
        ];

        commonFields.forEach(f => {
          const ref = schema.find(s => s.name === f);

          if (ref) {
            ref.tables = ref.tables.concat(customObjectsTables);
          }
        });
      }

      const currency = (req as any).accountSnapshot.get('currency');
      this.accountSchemaCurrency(schema, [currency]);
    }

    return schema;
  }

  // get all contact/deal/ticket properties, include custom hubspot properties (account uniques)
  async properties(token: Token, type: string, version: string): Promise<{default: any[]; custom: any[]}> {
    const req = await this.provider.request(`properties/${version}/${type}/properties`, token, type);
    const properties = req.data;

    return {
      default: properties.filter((p: any) => p.hubspotDefined),
      custom: properties.filter((p: any) => !p.hubspotDefined),
    };
  }
  // get all customized contact stages (for resolving 'lifecyclestage' id in contacts report)
  async contactStages(token: Token) {
    // https://legacydocs.hubspot.com/docs/methods/contacts/get_contact_property
    const contactLifecycleStages = await this.provider.request(
      'properties/v1/contacts/properties/named/lifecyclestage',
      token,
      'lifecyclestage',
      {}
    );
    return (contactLifecycleStages.data as any).options.reduce((acc: any, curr: any) => {
      acc[curr.value] = curr.label;
      return acc;
    }, {});
  }

  // get all customised deal stages (for resolving 'dealstage' id in deals report)
  // get all customised ticket stages (for resolving 'hs_pipeline' and 'hs_pipeline_stage' id in deals report)
  async pipelineStages(token: Token, type: string): Promise<Dictionary> {
    const req = await this.provider.request(`crm-pipelines/v1/pipelines/${type}`, token, `${type}Stages`);
    const pipelines = (req.data as any).results;

    const stages: Dictionary = {};
    pipelines.forEach((pipeline: any) => {
      const pipelineId = pipeline.pipelineId;
      stages[pipelineId] = {label: pipeline.label, stages: {}};
      pipeline.stages.forEach((stage: any) => {
        stages[pipelineId].stages[stage.stageId] = stage.label;
      });
    });

    return stages;
  }

  // get all contact persona (for resolving 'hubspot_owner_id' in deals report)
  async contactPersona(token: Token): Promise<Dictionary> {
    const res = await this.properties(token, 'contacts', HubspotPropertiesTypes['contacts'] as string);

    const contactPersona: Dictionary = {};
    res.default
      .find(p => p.name === 'hs_persona')
      .options.forEach((option: any) => {
        contactPersona[option.value] = option.description;
      });

    return contactPersona;
  }

  // get all deal owners (for resolving 'hubspot_owner_id' in deals report)
  async dealOwners(token: Token): Promise<Dictionary> {
    const req = await this.provider.request('owners/v2/owners', token, 'dealOwners');
    const owners = req.data;

    const dealOwners: Dictionary = {};
    owners.forEach((owner: any) => {
      if (owner.firstName === '' && owner.lastName === '') {
        // name is sometimes blank
        dealOwners[owner.ownerId] = owner.email || null;
      } else {
        dealOwners[owner.ownerId] = owner.firstName + ' ' + owner.lastName;
        if (owner.firstName === '') {
          dealOwners[owner.ownerId] = owner.lastName;
        }
        if (owner.lastName === '') {
          dealOwners[owner.ownerId] = owner.firstName;
        }
      }
    });

    return dealOwners;
  }

  getPropertyRequiredFields(p: any): HubSpotCustomProperty {
    return {
      name: p.name,
      label: p.label,
      description: p.description,
      type: p.type,
    };
  }

  // https://developers.hubspot.com/docs/api/crm/crm-custom-objects
  async customObjects(account: HubSpotAccount): Promise<Dictionary<HubSpotCustomObject>> {
    if (!account.scopes.find(s => s === 'crm.objects.custom.read')) {
      return {};
    }

    const req = await this.provider.request('crm/v3/schemas', account.token, 'custom');
    const res = (req.data as any).results;

    const customObjects: Dictionary = {};
    res.map((t: any) => {
      const tableId = `custom_obj_${t.name}`;
      customObjects[tableId] = {};

      customObjects[tableId].id = t.fullyQualifiedName;
      customObjects[tableId].name = t.labels.plural;
      customObjects[tableId].searchableProperties = t.searchableProperties;
      customObjects[tableId].properties = t.properties.map((p: any) => this.getPropertyRequiredFields(p));
    });

    return customObjects;
  }

  async accountConfig(account: HubSpotAccount): Promise<ConfigItem[]> {
    const contactPersona = await this.contactPersona(account.token);
    const dealOwners = await this.dealOwners(account.token);

    const dealStages = await this.pipelineStages(account.token, 'deals');
    const ticketStages = await this.pipelineStages(account.token, 'tickets');
    const contactStages = await this.contactStages(account.token);

    // retrieve "contact", "companies", "deal", "ticket" custom properties
    const customproperties: Dictionary<HubSpotCustomProperty[]> = {};
    await Promise.all(
      Object.entries(HubspotPropertiesTypes).map(async ([type, version]) => {
        const properties = await this.properties(account.token, type, version as string);
        customproperties[type] = properties.custom.map((p: any) => ({
          name: p.name,
          label: p.label,
          description: p.description,
          type: p.type,
        }));
      })
    );
    const accessAndScopes = await this.provider.accessAndScopes(account.token);
    const customObjects = await this.customObjects(account);

    await accountsService.update(this.provider.id(account), {
      contactPersona,
      dealOwners,
      dealStages,
      ticketStages,
      customproperties,
      customObjects,
      contactStages,
      scopes: accessAndScopes.scopes,
    });

    return super.accountConfig(account);
  }

  buildData(res: any): any[] {
    const report: any[] = [];
    Object.keys(res).forEach(date => {
      res[date].forEach((datum: any) => {
        report.push({
          date: date,
          ...datum,
        });
      });
    });

    return report;
  }

  formDimensions(form: any) {
    return {
      form_name: form.name,
      form_type: form.formType,
    };
  }

  collectCustomProperties(datum: any, customProperties: Set<string>) {
    const custom: any = {};
    Object.keys(datum).forEach(key => {
      if (customProperties.has(key)) {
        if (datum[key]) {
          // do not insert null's to the custom string
          custom[key] = datum[key];
        }
        delete datum[key];
      }
    });

    return JSON.stringify(custom);
  }

  creatBody(config: HubSpotReportDataConfig, dateRange: DateRange, properties: any) {
    let filter = {};
    switch (config.filter) {
      case 'created':
        const createdDate = config.type.startsWith('custom_obj_') ? 'hs_createdate' : 'createdate';

        filter = {
          filters: [
            {
              propertyName: createdDate,
              operator: 'GTE',
              value: dateRange.start.getTime(),
            },
            {
              propertyName: createdDate,
              operator: 'LT',
              value: dateRange.end.getTime(),
            },
          ],
        };
        break;
      case 'modified':
        filter = {
          filters: [
            {
              propertyName: HubspotPropertiesSearchLastModifiedDate[config.type],
              operator: 'GTE',
              value: dateRange.start.getTime(),
            },
            {
              propertyName: HubspotPropertiesSearchLastModifiedDate[config.type],
              operator: 'LT',
              value: dateRange.end.getTime(),
            },
            {
              propertyName: 'createdate',
              operator: 'LT',
              value: dateRange.start.getTime(),
            },
          ],
        };
        break;
    }
    return {
      filterGroups: [filter],
      properties: properties,
      limit: 100,
      after: config.page || 0,
    };
  }

  async reportData(
    account: HubSpotAccount,
    dateRange: DateRange,
    config: HubSpotReportDataConfig
  ): Promise<AsyncDataResponse> {
    const dateStart = toShortISO(dateRange.start);
    const start = dateStart.split('-').join('');
    const end = toShortISO(dateRange.end).split('-').join('');

    const today = toShortISO(new Date());

    let customProperties: string[], customPropertiesSet: Set<string>, properties: string[];

    let req: DataResponse, res: any, report: any[], body: any;

    // Custom Objects reports
    if (account.customObjects && config.type in account.customObjects) {
      if (config.fields) {
        // Custom objects should behave as dateRangeExclusive tables
        dateRange.exclusive = true;
        dateRange.end.setDate(dateRange.end.getDate() + 1);

        properties = config.fields.map(f => f.slice(config.type.length + 1)).filter(Boolean);
        body = this.creatBody(config, dateRange, properties);

        // https://developers.hubspot.com/docs/api/crm/search
        req = await this.provider.request(
          `crm/v3/objects/${account.customObjects[config.type].id}/search`,
          account.token,
          config.type,
          {},
          body,
          'POST'
        );
        if (Array.isArray(req.data)) {
          // case of split date range
          return req;
        }
        res = req.data.results;

        const dealOwners = account.dealOwners || {};

        report = res
          .map((entity: any) => entity.properties)
          .map((datum: any) => {
            const date = datum.hs_createdate;

            // resolve ids
            if (datum.hubspot_owner_id) {
              datum.hubspot_owner = dealOwners[datum.hubspot_owner_id];
            }

            // add custom object table name as fields prefix
            datum = {[config.type]: datum};

            datum.date = date;

            return datum;
          });

        return new DataResponse(report, req.extras, account.timezone);
      }

      return new DataResponse([]);
    }

    // Other reports
    switch (config.type) {
      case 'lists': // lifetime
        req = await this.provider.request('contacts/v1/lists', account.token, 'lists', {
          count: 250,
          ...config.page,
        });
        res = req.data.lists;

        report = res.map((datum: any) => {
          return {
            date: today,
            list_id: datum.listId,
            list_name: datum.name,
            list_type: datum.listType,
            lastSizeChangeAt: new Date(datum.metaData.lastSizeChangeAt),
            size: datum.metaData.size,
          };
        });

        return new DataResponse(report, req.extras);
      case 'emails_stats': // lifetime
        req = await this.provider.request('marketing-emails/v1/emails/with-statistics', account.token, 'emails', {
          limit: 300,
          ...config.page,
        });
        res = req.data.objects.filter((r: any) => r.stats);

        report = res.map((datum: any) => ({
          date: today,
          publishDate: new Date(datum.publishDate),

          campaignName: datum.campaignName,
          campaignUtm: datum.campaignUtm,
          type: datum.emailType,
          name: datum.name,
          primaryEmailCampaignId: datum.primaryEmailCampaignId,
          reportId: datum.id,

          subject: datum.subject,
          url: datum.url,

          fromName: datum.fromName,
          replyTo: datum.replyTo,

          ...datum.stats.counters,
          open_device_breakdown: JSON.stringify(datum.stats.deviceBreakdown.open_device_type),
          click_device_breakdown: JSON.stringify(datum.stats.deviceBreakdown.click_device_type),
        }));

        return new DataResponse(report, req.extras);
      // ask about daily aggregation - https://community.hubspot.com/t5/APIs-Integrations/Get-month-over-month-email-statistics/m-p/276078/highlight/false#M25152
      // TODO https://community.hubspot.com/t5/APIs-Integrations/Email-Performance-by-day/m-p/295107#M27656
      // case 'emails_events': // daily email stats as events
      //   return await this.request('email/public/v1/events', accessToken, 'events', {
      //     startTimestamp: dateRange.start.getTime(),
      //     endTimestamp: dateRange.end.getTime(),
      //     limit: 1000
      //   });
      case 'geo': // lifetime
        // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
        req = await this.provider.request('analytics/v2/reports/geolocation/total', account.token, 'analytics');
        res = req.data.breakdowns;

        report = res
          .filter((datum: any) => datum.breakdown.length === 2) // enforce 2-letters form, weird geolocation #2869
          .map((datum: any) => ({
            date: today,
            country: datum.breakdown,
            geo_visits: datum.visits,
            geo_visitors: datum.visitors,
            geo_newVisitorSessionRate: datum.newVisitorSessionRate,
          }));

        return new DataResponse(report);
      case 'sources': // New Contacts By Source, Marketing Performance - Sessions (visits), Contacts and Customers, Contact Performance, Sessions By Source (visits)
        // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
        req = await this.provider.request('analytics/v2/reports/sources/daily', account.token, 'analytics', {
          start,
          end,
        });
        res = req.data;

        report = this.buildData(res);

        return new DataResponse(report);
      case 'landing_pages_dimensions':
        req = await this.provider.request('content/api/v2/pages', account.token, 'landing_pages_dimensions', {
          limit: 1000,
          ...config.page,
        });
        res = req.data.objects;

        report = res
          .filter((l: any) => l.landing_page)
          .map((datum: any) => ({
            landing_page: {
              id: datum.analytics_page_id,
              name: datum.name,
              title: datum.html_title,
              description: datum.meta_description,

              author: datum.author,
              author_name: datum.author_name,

              image: datum.screenshot_preview_url,
              absolute_url: datum.absolute_url,
              live_domain: datum.live_domain,

              publish_date: datum.publish_date > 0 ? new Date(datum.publish_date) : null,
            },
          }));

        return new DataResponse(report, req.extras);
      case 'landing_pages': // Landing Page Performance
        req = await this.provider.request('analytics/v2/reports/landing-pages/total', account.token, 'analytics', {
          start,
          end,
        });
        res = req.data.breakdowns;

        report = res.map((datum: any) => {
          datum.date = dateStart;

          datum.landing_page_id = datum.breakdown;
          delete datum.breakdown;

          return datum;
        });

        return new DataResponse(report);
      case 'utm_campaign':
      case 'utm_source':
      case 'utm_medium':
      case 'utm_content':
      case 'utm_term':
        const type = config.type.split('_')[1];
        req = await this.provider.request(`analytics/v2/reports/utm-${type}s/total`, account.token, 'analytics', {
          start,
          end,
        });
        res = req.data.breakdowns;

        report = res.map((datum: any) => {
          datum.date = dateStart;

          datum[config.type] = datum.breakdown;
          delete datum.breakdown;

          return datum;
        });

        return new DataResponse(report);
      case 'forms':
        req = await this.provider.request('analytics/v2/reports/forms/total', account.token, 'analytics', {
          start,
          end,
          limit: 1000,
          ...config.page,
        });
        res = req.data.breakdowns;

        // get form dimensions (can become dateRangeInv table if live request will make problems)
        const formsDimensionsMap: Dictionary = {};
        if (
          account.scopes.includes('forms') && // new scope "forms" added (2020-05-10). old users that not have this scope will get only form_id without dimensions
          config.fields &&
          (config.fields.includes('form_name') || config.fields.includes('form_type'))
        ) {
          // query form dimensions only if needed
          const formsReq = await this.provider.request('forms/v2/forms', account.token, 'forms', {formTypes: 'ALL'});
          const formsRes = formsReq.data;
          formsRes.forEach(form => {
            formsDimensionsMap[form.guid] = this.formDimensions(form);
          });

          res
            .map((datum: any) => datum.breakdown)
            .filter((f: any) => !formsDimensionsMap[f])
            .map((f: any) => {
              formsDimensionsMap[f] = {
                form_name: `Deleted form ${f}`,
                form_type: 'DELETED',
              };
            });
        }

        report = res.map((datum: any) => {
          datum.date = dateStart;

          datum.form_id = datum.breakdown;
          delete datum.breakdown;
          delete datum.mappedBreakdown;

          return {
            ...datum,
            ...formsDimensionsMap[datum.form_id],
          };
        });

        return new DataResponse(report, req.extras);
      case 'forms_daily':
        req = await this.provider.request('analytics/v2/reports/forms/summarize/daily', account.token, 'analytics', {
          start,
          end,
        });
        res = req.data;

        report = Object.entries<[any]>(res).map(([date, datum]) => ({
          date,
          ...datum[0],
        }));

        return new DataResponse(report);
      case 'pages':
        req = await this.provider.request('analytics/v2/reports/pages/total', account.token, 'analytics', {
          start,
          end,
        });
        res = req.data.breakdowns;

        report = res.map((datum: any) => {
          datum.date = dateStart;

          datum.page_id = datum.breakdown;
          datum.page_name = datum.meta;
          delete datum.breakdown;
          delete datum.meta;

          return datum;
        });

        return new DataResponse(report);
      case 'contacts': // lifetime
        const owners = account.dealOwners || {};
        const contactPersona = account.contactPersona || {};

        customProperties = account.customproperties
          ? account.customproperties[config.type].map((p: any) => p.name)
          : [];
        properties = HubSpotDefaultProperties[config.type] as string[];

        // getting "Request-URI Too Large" error, do not ask for custom properties for accounts that have a lot of them #3727
        const propertiesLength = properties.join(',').length;
        const customPropertiesLength = customProperties.join(',').length;
        if (customPropertiesLength + propertiesLength <= 15012) {
          properties = (HubSpotDefaultProperties[config.type] as string[]).concat(customProperties);
        }

        req = await this.provider.request('crm/v3/objects/contacts', account.token, 'contacts', {
          properties: properties.join(','),
          limit: 100,
          after: config.page || 0,
        });
        const contacts = req.data.results;

        customPropertiesSet = new Set(customProperties);
        const contactStages = account.contactStages || {};

        report = contacts
          .map((c: any) => c.properties)
          .map((datum: any, index: number) => {
            const fixed: any = {};
            const custom: any = {};

            Object.keys(datum).forEach(key => {
              fixed[key] = datum[key];

              if (customPropertiesSet.has(key)) {
                // collect custom properties
                if (fixed[key]) {
                  custom[key] = fixed[key];
                }
                delete fixed[key];
              }
            });

            fixed.date = fixed.createdate;
            fixed.custom = JSON.stringify(custom);
            fixed.company_hs_object_id = fixed.associatedcompanyid; // for join

            if (fixed.total_revenue) {
              fixed.total_revenue = Number(fixed.total_revenue);
            }
            if (fixed.lifecyclestage && contactStages[fixed.lifecyclestage]) {
              // map contact stage value to contact stage label
              fixed.lifecyclestage = contactStages[fixed.lifecyclestage];
            }
            // resolve ids
            fixed.hubspot_owner = owners[fixed.hubspot_owner_id];
            fixed.hs_persona = contactPersona[fixed.hs_persona];

            delete contacts[index]; // clean memory

            return fixed;
          });

        return new DataResponse(report, req.extras, account.timezone);
      case 'companies': // lifetime
        customProperties = account.customproperties
          ? account.customproperties[config.type].map((p: any) => p.name)
          : [];
        properties = (HubSpotDefaultProperties[config.type] as string[]).concat(customProperties);

        req = await this.provider.request('crm/v3/objects/companies', account.token, 'companies', {
          properties: properties,
          limit: 100,
          after: config.page || 0,
        });
        const companies = req.data.results;

        customPropertiesSet = new Set(customProperties);

        report = companies
          .map((c: any) => c.properties)
          .map((datum: any) => {
            datum.date = datum.createdate;

            datum.company_hs_object_id = datum.hs_object_id; // for join
            datum.company_name = datum.name;
            delete datum.hs_object_id;
            delete datum.name;

            datum.custom = this.collectCustomProperties(datum, customPropertiesSet);

            return datum;
          });

        return new DataResponse(report, req.extras, account.timezone);
      case 'deals':
      case 'tickets':
        if (config.type === 'tickets' && !account.scopes.includes('tickets')) {
          // new optional_scope 16/08/2020
          return new DataResponse([]);
        }

        const dealOwners = account.dealOwners || {};
        const dealStages = account.dealStages || {};
        const ticketStages = account.ticketStages || {};

        customProperties = account.customproperties
          ? account.customproperties[config.type].map((p: any) => p.name)
          : [];
        properties = (HubSpotDefaultProperties[config.type] as string[]).concat(customProperties);

        // make 2 reports with different queries - for created and modified reports. if modified failed at list we got the created
        body = this.creatBody(config, dateRange, properties);

        // https://developers.hubspot.com/docs/api/crm/search
        req = await this.provider.request(
          `crm/v3/objects/${config.type}/search`,
          account.token,
          config.type,
          {},
          body,
          'POST'
        );
        if (Array.isArray(req.data)) {
          // case of split date range
          return req;
        }
        res = req.data.results;

        customPropertiesSet = new Set(customProperties);

        report = res.map((entity: any) => entity.properties);
        report.forEach((datum: any) => {
          // fallback for createdate (hs_createdate is hubspot api-hidden field)
          if (datum.createdate === '') {
            datum.createdate = datum.hs_createdate;
          }
          delete datum.hs_createdate;

          datum.date = datum.createdate;
          datum[`${HubspotPropertiesIdPref[config.type]}hs_object_id`] = datum.hs_object_id; // unique name for object id

          for (const field of HubspotRoundingFields) {
            if (datum[field]) {
              // Convert these fields to numbers
              datum[field] = Number(datum.amount_in_home_currency);
            }
          }

          // resolve ids
          datum.hubspot_owner = dealOwners[datum.hubspot_owner_id];

          let pipelineId;
          // operations on fields per report type
          switch (config.type) {
            case 'deals':
              pipelineId = datum.pipeline;
              if (pipelineId in dealStages) {
                datum.pipeline = dealStages[pipelineId] ? dealStages[pipelineId].label : pipelineId;
                datum.dealstage = dealStages[pipelineId]
                  ? dealStages[pipelineId].stages[datum.dealstage]
                  : datum.dealstage;
              }

              datum.hs_manual_forecast_category = datum.hs_manual_forecast_category
                ? HubSpotForecastCategory[datum.hs_manual_forecast_category]
                : null;

              datum.hs_is_closed = datum.hs_is_closed === 'true'; // make it boolean not string
              delete datum.hs_object_id;
              break;
            case 'tickets':
              pipelineId = datum.hs_pipeline;
              if (pipelineId in ticketStages) {
                datum.hs_pipeline = ticketStages[pipelineId].label;
                datum.hs_pipeline_stage = ticketStages[pipelineId].stages[datum.hs_pipeline_stage];
              }

              delete datum.hs_object_id;
              break;
          }

          datum.custom = this.collectCustomProperties(datum, customPropertiesSet);

          return datum;
        });

        return new DataResponse(report, req.extras, account.timezone);

      case 'line_items':
        // #4385 https://legacydocs.hubspot.com/docs/methods/line-items/get-all-line-items
        if (!account.scopes.includes('e-commerce')) {
          return new DataResponse([]);
        }
        // TODO handling with line items custom properties
        properties = HubSpotDefaultProperties[config.type] as string[];
        body = this.creatBody(config, dateRange, properties);

        req = await this.provider.request(
          `crm/v3/objects/${config.type}/search`,
          account.token,
          config.type,
          {},
          body,
          'POST'
        );
        if (Array.isArray(req.data)) {
          // case of split date range
          return req;
        }

        res = req.data.results;

        const indexId = 'line_item_hs_object_id';
        report = res.map((entity: any) => entity.properties);
        report.forEach((datum: any) => {
          datum[indexId] = datum.hs_object_id; // unique name for object id
          delete datum.hs_object_id;
          datum.date = datum.createdate;

          return datum;
        });

        if (report.length) {
          // figure out line item associated deal
          const associationsReq: DataResponse = await this.provider.request(
            'crm/v3/associations/line_items/deals/batch/read',
            account.token,
            'associations',
            {},
            {
              inputs: report.map((datum: any) => ({id: datum[indexId]})),
            },
            'POST'
          );
          const associationsRes = associationsReq.data.results;

          const associations: Dictionary = {};
          associationsRes.forEach((datum: any) => {
            associations[datum.from.id] = datum.to[0].id;
          });

          report.forEach((datum: any) => {
            datum.deal_hs_object_id = associations[datum.line_item_hs_object_id];
          });
        }

        return new DataResponse(report, req.extras, account.timezone);
      case 'posts': // TODO may need pagination
        if (account.scopes.includes('social')) {
          // https://developers.hubspot.com/docs/methods/social_media/get_broadcasts
          req = await this.provider.request('broadcast/v1/broadcasts', account.token, 'social');
          res = req.data;

          report = res.map((datum: any) => {
            datum.form_id = datum.breakdown;
            delete datum.breakdown;
            delete datum.mappedBreakdown;

            return {
              date: new Date(datum.triggerAt),
              createdAt: new Date(datum.createdAt),
              post_id: datum.broadcastGuid,

              text: datum.messageText,
              image: datum.content.photoUrl || datum.content.imageUrl,
              url: datum.messageUrl,
              status: datum.status,
              channel: datum.channelKey.split(':')[0],

              clicks: datum.clicks, // for other social media metrics, submitted: https://community.hubspot.com/t5/APIs-Integrations/Social-media-reports-via-API/m-p/347026#M34039
            };
          });

          return new DataResponse(report);
        } else {
          return new DataResponse([]);
        }
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: HubSpotAccount) {
    const tasks = super.queries(account);
    ['deals', 'tickets', 'line_items'].forEach(type => {
      tasks[type] = [
        {[this.mainKey]: account.id, filter: 'created'},
        {[this.mainKey]: account.id, filter: 'modified'},
      ];
    });

    return tasks;
  }

  async reportQueries(
    account: HubSpotAccount,
    dateRange?: DateRange<Date>
  ): Promise<TypedDictionary<ReportDataConfig['type'], Omit<ReportDataConfig, keyof ReportDataConfig>[]>> {
    const tasks: any = await super.reportQueries(account, dateRange);

    // Custom objects tasks TODO must not be in regular queries, add test in v4
    Object.keys(account.customObjects || {}).forEach(type => {
      tasks[type] = [{[this.mainKey]: account.id, filter: 'created'}];
    });

    return tasks;
  }

  canRun(task: Task, management: any): boolean {
    if (task.type !== 'deals' && task.type !== 'tickets' && task.type !== 'line_items') {
      return true;
    }

    return super.canRun(task, management);
  }

  async formatReportData(data: Dictionary[]) {
    if (data.length > 0) {
      const source = 'hs_analytics_source';
      if (source in data[0]) {
        // if field in requested fields
        data.forEach(
          datum =>
            (datum[source] = HubSpotTrafficSource[datum[source]] ? HubSpotTrafficSource[datum[source]] : datum[source])
        ); // make readable source
      }
    }

    return data;
  }
}
