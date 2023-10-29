import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AuthorizationError, BadRequestError, CodedError, UnrecoverableError} from '../../utils/errors/errors';
import {dayTime, mysqlDate, yearTime} from '../../../../shared/utils/date/date';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';
import fetch from 'node-fetch';
import * as url from 'url';
import {canSplitDateRange, equallySplitDateRange, splitDateRange} from '../../utils/split-date-range/split-date-range';
import {
  LinkedInAdsCampaignType,
  LinkedInAdsCompanySizeMap,
  LinkedInAdsMetrics,
  LinkedInAdsNonDemographicMetrics,
  LinkedInAdsReportKey,
  LinkedInAdsRequiredFields,
  LinkedInAdsReverseDictionary,
  LinkedInAdsURNPrefix,
  LinkedInApiProtocolVersionHeaders,
  LinkedInApiVersionHeaders,
} from './linkedin.config';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {Request} from 'express';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {ProviderAccountDocument} from '../base/account.document';
import {accountsService, sql} from '../../services';
import * as moment from 'moment-timezone';

export type LinkedInAdsType =
  | 'company'
  | 'account'
  | 'campaign'
  | 'creative'
  | 'campaign_group'
  | 'conversion'
  | 'serving_location'
  | 'card_index'
  | 'member_company_size'
  | 'member_industry'
  | 'member_seniority'
  | 'member_job_title'
  | 'member_job_function'
  | 'member_country'
  | 'member_region'
  | 'member_county'
  | 'member_company'
  | 'member_company_size_campaigns'
  | 'member_industry_campaigns'
  | 'member_seniority_campaigns'
  | 'member_job_title_campaigns'
  | 'member_job_function_campaigns'
  | 'member_country_campaigns'
  | 'member_region_campaigns'
  | 'member_county_campaigns'
  | 'member_company_campaigns'
  | 'campaigngroups_dimensions'
  | 'campaigns_dimensions'
  | 'creatives_dimensions'
  | 'conversions_dimensions'
  | 'geo_resolver_country'
  | 'geo_resolver_region'
  | 'geo_resolver_county'
  | 'functions'
  | 'industries'
  | 'seniorities'
  | 'titles';
const linkedInAdsTypes: LinkedInAdsType[] = [
  'company',
  'account',
  'campaign',
  'creative',
  'campaign_group',
  'conversion',
  'serving_location',
  'card_index',
  'member_company_size',
  'member_industry',
  'member_seniority',
  'member_job_title',
  'member_job_function',
  'member_country',
  'member_region',
  'member_county',
  'member_company',
  'campaigngroups_dimensions',
  'campaigns_dimensions',
  'creatives_dimensions',
  'conversions_dimensions',
  'geo_resolver_country',
  'geo_resolver_region',
  'geo_resolver_county',
];
const linkedInAdsByCampaignTypes: LinkedInAdsType[] = [
  'member_company_size_campaigns',
  'member_industry_campaigns',
  'member_seniority_campaigns',
  'member_job_title_campaigns',
  'member_job_function_campaigns',
  'member_country_campaigns',
  'member_region_campaigns',
  'member_county_campaigns',
  'member_company_campaigns',
];
const linkedInAdsDictionaryTypes: LinkedInAdsType[] = ['functions', 'industries', 'seniorities', 'titles'];

export interface LinkedInAdsReportDataConfig extends ReportDataConfig {
  type: LinkedInAdsType;
  account_urn: string;
  campaign_urn?: string;
}

export interface LinkedInAdsSubAccount {
  id: number;
  name: string;
  campaigns?: Dictionary; // campaign_id -> boolean isActive campaign
  campaign_groups?: string[];
  reference: string; // the company urn that the ads account belong to
  currency: string;
}

const campaigngroupsDimensionsJoin = {
  isUnique: true,
  keys: ['campaigngroup_urn'],
};

const campaignsDimensionsJoin = {
  isUnique: true,
  keys: ['campaign_urn'],
  extra: {
    campaigngroups_dimensions: campaigngroupsDimensionsJoin,
  },
};

const creativesDimensionsJoin = {
  isUnique: true,
  keys: ['creative_urn'],
  extra: {
    campaigns_dimensions: campaignsDimensionsJoin,
  },
};

const conversionsDimensionsJoin = {
  isUnique: true,
  keys: ['conversion_urn'],
};

const geoResolver = {
  isUnique: true,
  keys: ['geo_id'],
};

const functionsJoin = {
  isUnique: true,
  keys: ['member_job_function_id'],
};

const industriesJoin = {
  isUnique: true,
  keys: ['member_industry_id'],
};

const senioritiesJoin = {
  isUnique: true,
  keys: ['member_seniority_id'],
};

const titlesJoin = {
  isUnique: true,
  keys: ['member_job_title_id'],
};

export class LinkedInAdsConnector extends DataConnector<
  LinkedInAccount,
  LinkedInOAuthProvider,
  LinkedInAdsReportDataConfig
> {
  title = 'LinkedIn Ads';

  configMainKey = 'account_urn';

  useRequestedConfig = false; // TODO - Amit

  // All demographics tables are live because of the data is approximate
  dontFetch = new Set<LinkedInAdsType>([
    'member_company_size',
    'member_industry',
    'member_seniority',
    'member_job_title',
    'member_job_function',
    'member_country',
    'member_region',
    'member_county',
    'member_company',
    'member_company_size_campaigns',
    'member_industry_campaigns',
    'member_seniority_campaigns',
    'member_job_title_campaigns',
    'member_job_function_campaigns',
    'member_country_campaigns',
    'member_region_campaigns',
    'member_county_campaigns',
    'member_company_campaigns',
    'geo_resolver_country',
    'geo_resolver_county',
    'geo_resolver_region',
  ]);
  dateRangeSensitive = {
    // for Reach accurate data, if errored with "too much data requested" (not always request for ALL granularity) - think on other solution
    company: Infinity,
    account: Infinity,
    campaign: Infinity,
    creative: Infinity,
    campaign_group: Infinity,
    conversion: Infinity,
    serving_location: Infinity,
    card_index: Infinity,

    // breakdowns and breakdowns by campaign reports always query totals (ALL) because of the data is approximate
    member_company_size: Infinity,
    member_industry: Infinity,
    member_seniority: Infinity,
    member_job_title: Infinity,
    member_job_function: Infinity,
    member_country: Infinity,
    member_region: Infinity,
    member_county: Infinity,
    member_company: Infinity,

    member_company_size_campaigns: Infinity,
    member_industry_campaigns: Infinity,
    member_seniority_campaigns: Infinity,
    member_job_title_campaigns: Infinity,
    member_job_function_campaigns: Infinity,
    member_country_campaigns: Infinity,
    member_region_campaigns: Infinity,
    member_county_campaigns: Infinity,
    member_company_campaigns: Infinity,
  };
  dateRangeInvariant = new Set<LinkedInAdsType>([
    'campaigngroups_dimensions',
    'campaigns_dimensions',
    'creatives_dimensions',
    'conversions_dimensions',
    'functions',
    'industries',
    'seniorities',
    'titles',
    'geo_resolver_country',
    'geo_resolver_region',
    'geo_resolver_county',
  ]);

  tablesPriority = [
    'account',
    'campaign_group',
    'campaign',
    'creative',
    'company',
    'conversion',
    'serving_location',
    'card_index',
    'member_company_size',
    'member_industry',
    'member_seniority',
    'member_job_title',
    'member_job_function',
    'member_country',
    'member_region',
    'member_county',
    'member_company',
  ]; // Non-Demographic tables first

  tablesJoin = {
    campaign_group: {
      campaigngroups_dimensions: campaigngroupsDimensionsJoin,
    },
    campaigns_dimensions: {
      campaigngroups_dimensions: campaigngroupsDimensionsJoin,
    },
    creatives_dimensions: {
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    campaign: {
      campaigngroups_dimensions: campaigngroupsDimensionsJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    creative: {
      creatives_dimensions: creativesDimensionsJoin,
    },
    member_company_size_campaigns: {
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_industry_campaigns: {
      industries: industriesJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_seniority_campaigns: {
      seniorities: senioritiesJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_job_title_campaigns: {
      titles: titlesJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_job_function_campaigns: {
      functions: functionsJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_country_campaigns: {
      geo_resolver_country: geoResolver,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_region_campaigns: {
      geo_resolver_region: geoResolver,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_county_campaigns: {
      geo_resolver_county: geoResolver,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_company_campaigns: {
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    member_country: {
      geo_resolver_country: geoResolver,
    },
    member_region: {
      geo_resolver_region: geoResolver,
    },
    member_county: {
      geo_resolver_county: geoResolver,
    },
    conversion: {
      conversions_dimensions: conversionsDimensionsJoin,
    },
    member_industry: {
      industries: industriesJoin,
    },
    member_seniority: {
      seniorities: senioritiesJoin,
    },
    member_job_function: {
      functions: functionsJoin,
    },
    member_job_title: {
      titles: titlesJoin,
    },
  };

  optionalQueries = new Set(linkedInAdsByCampaignTypes);

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content'],
    keyword: ['utm_term'],
    adDestinationUrl: ['destination_url'],
    adCost: ['costInLocalCurrency'],
    adClicks: ['clicks'],
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    appsScriptId: '1FaLQVxKGHGR_PJPbH6CRGezOfSnbbBr0pkPmvbfpZrgcZk3Iskkub0jL',
    deploymentId: 'AKfycbxi_wYFELWtVU0TyHS8CC7QIuaH1dcUSWgvueG5gctkvd7QcjhKttI',
    templateId: '5c8a41ee-25f0-4a21-9f04-0a83e5b89e68',
  };

  reportTypes: LinkedInAdsType[] = linkedInAdsTypes
    .concat(linkedInAdsByCampaignTypes)
    .concat(linkedInAdsDictionaryTypes);

  constructor() {
    super('linkedin_ads', new LinkedInOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: LinkedInAdsSubAccount[] = (req as any).accountSnapshot.get('accounts') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(this.buildURN('account', id)));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these linkedin ads accounts. Please reconnect. | ');
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    // Add ID fields (converted from URN) #2777
    Object.entries(LinkedInAdsURNPrefix).forEach(([k, v]) => {
      const urn = schema.find(f => f.name === `${k}_urn`);

      if (urn) {
        schema.push({
          ...urn,
          name: `${k}_id`,
          label: urn.label.replace('URN', 'ID'),
          formula: `REGEXP_EXTRACT(${k}_urn, '${v}(.*)')`,
        });
      }
    });

    return schema;
  }

  buildURN(type: string, id: any) {
    return `${LinkedInAdsURNPrefix[type]}${id}`;
  }

  async conversions(token: Token, account_id: number): Promise<any[]> {
    // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads-reporting/conversion-tracking?view=li-lms-2022-09&tabs=https#find-conversions-by-ad-account
    const conversions = await this.provider.requestSync(
      '/rest/conversions',
      token,
      'conversions',
      {
        q: 'account',
        account: this.buildURN('account', account_id),
      },
      LinkedInApiVersionHeaders
    );

    return conversions.map(conversion => ({urn: this.buildURN('conversion', conversion.id), ...conversion}));
  }

  async creatives(token: Token, campaign_id: string): Promise<any[]> {
    const searchParams: any = {};
    searchParams['campaigns'] = `List(${this.buildURN('campaign', campaign_id)})`;

    // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/account-structure/create-and-manage-creatives-new?view=li-lms-2022-09&tabs=http#search-for-creatives
    const creatives = await this.provider.requestSync(
      '/rest/creatives',
      token,
      'creatives',
      {
        q: 'criteria',
        count: 100, // must be 100 because of #2923 that errored when asking for 1000, and also campaign should have maximum 100 creatives anyway
        ...searchParams,
      },
      {...LinkedInApiVersionHeaders, ...LinkedInApiProtocolVersionHeaders}
    );

    return creatives.map(creative => ({urn: this.buildURN('creative', creative.id), ...creative}));
  }

  async campaigngroups(token: Token, account_id: number): Promise<any[]> {
    const searchParams: any = {};
    searchParams['search.account.values[0]'] = this.buildURN('account', account_id);

    // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/account-structure/create-and-manage-campaign-groups?view=li-lms-2022-09&tabs=http#search-for-campaign-groups
    return this.provider.requestSync(
      '/rest/adCampaignGroups',
      token,
      'campaigngroups',
      {
        q: 'search',
        count: 1000,
        ...searchParams,
      },
      LinkedInApiVersionHeaders
    );
  }

  async campaigns(token: Token, account_id: number, activeOnly = false): Promise<any[]> {
    const searchParams: any = {};
    searchParams['search.account.values[0]'] = this.buildURN('account', account_id);

    // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/account-structure/create-and-manage-campaigns?view=li-lms-2022-09&tabs=http#search-for-campaigns
    return this.provider.requestSync(
      '/rest/adCampaigns',
      token,
      'campaigns',
      {
        q: 'search',
        count: 1000,
        ...searchParams,
      },
      LinkedInApiVersionHeaders
    );
  }

  //returns array of accounts URN's and names that have ACTIVE status
  async accounts(token: Token): Promise<LinkedInAdsSubAccount[]> {
    const accounts = await this.provider.requestSync(
      '/rest/adAccounts',
      token,
      'accounts',
      {
        q: 'search',
        search: '(status:(values:List(ACTIVE)))',
      },
      {
        ...LinkedInApiVersionHeaders,
        ...LinkedInApiProtocolVersionHeaders,
      }
    );

    const reducedAccounts = accounts.map(a => {
      return {
        id: a.id,
        name: a.name,
        reference: a.reference,
        currency: a.currency,
      };
    });

    return Promise.all(
      reducedAccounts.map(async account => {
        // report 'linkedInAdsByCampaignTypes': accounts campaigns that have ACTIVE status
        const campaignsReq = await this.campaigns(token, account.id);
        const campaigns: Dictionary = {};
        campaignsReq.forEach(c => {
          // is campaign active or completed (filter in queries)
          if (c.status === 'ACTIVE' || c.status === 'COMPLETED') {
            campaigns[c.id] = [c.runSchedule.start, c.runSchedule.end || null];
          } else {
            campaigns[c.id] = null;
          }
        });

        return {
          ...account,
          campaigns,
        };
      })
    );
  }

  getConfigName(account: LinkedInAccount, config: any, extended = true) {
    const accounts = account.accounts || [];
    const adAccount = accounts.find(a => this.buildURN('account', a.id) === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount, extended);
  }

  async accountConfig(account: LinkedInAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);
    await accountsService.update(this.provider.id(account), {accounts});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'account_urn',
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: accounts.map(a => ({label: this.adAccountName(a, true), value: String(a.id)})),
      },
    ];
  }

  /* support new reports with account_id and old reports with account_urn
  in config moving to use account_id (Limit Exceeded: URLFetch URL Length) instead of account_urn
  convert account_id to account_urn for reporting */
  parseConfig(oldConfig: LinkedInAdsReportDataConfig) {
    const config = super.parseConfig(oldConfig);

    const cmk = this.configMainKey;
    config[cmk] = new Set([...config[cmk]].map((c: any) => (isNaN(c) ? c : this.buildURN('account', c))));

    return config;
  }

  dateFormat(date: Date, name: string) {
    return {
      ['dateRange.' + name + '.day']: date.getDate(),
      ['dateRange.' + name + '.month']: date.getMonth() + 1,
      ['dateRange.' + name + '.year']: date.getFullYear(),
    };
  }

  dateString(year: string, month: string, day: string) {
    // output: date as YYYY-MM-DD
    const d_day = Number(day) < 10 ? '0' + Number(day) : day;
    const d_month = Number(month) < 10 ? '0' + Number(month) : month;
    return `${year}-${d_month}-${d_day}`;
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, headers: any = {}): Promise<any> {
    const url = this.provider.config.apiUrl + path;

    console.info('requesting LinkedIn Ads', url, token.access_token, type, otherParams, headers);

    const res = await fetch(url, {
      headers: {
        ...headers,
        authorization: 'Bearer ' + token.access_token,
        'content-type': 'application/x-www-form-urlencoded',
        'x-http-method-override': 'GET',
      },
      method: 'POST',
      body: typeof otherParams === 'string' ? otherParams : this.provider.queryString(otherParams),
    });
    const json = await res.json();

    if (
      json.status === 400 &&
      json.message ===
        'The request returns too much data. Try reducing the amount of data returned by requesting fewer metrics, or by batching with a smaller date range or number of search entities.'
    ) {
      const dateRange: DateRange = {
        start: new Date(
          otherParams['dateRange.start.year'],
          otherParams['dateRange.start.month'] - 1,
          otherParams['dateRange.start.day']
        ),
        end: new Date(
          otherParams['dateRange.end.year'],
          otherParams['dateRange.end.month'] - 1,
          otherParams['dateRange.end.day']
        ),
      };

      let reports;
      if (dateRange.start && dateRange.end && canSplitDateRange(dateRange)) {
        const dateRanges = equallySplitDateRange(dateRange);

        console.info('Data limit reached. Splitting request by date', dateRanges);

        reports = await Promise.all(
          dateRanges.map(({start, end}) =>
            this.request(
              path,
              token,
              type,
              {
                ...otherParams,
                ...this.dateFormat(start, 'start'),
                ...this.dateFormat(end, 'end'),
              },
              headers
            )
          )
        );

        return {elements: reports.map(r => r.elements).reduce((a, b) => a.concat(b), [])};
      } else {
        // narrowing by campaignType
        console.log('in narrowing');
        reports = await Promise.all(
          LinkedInAdsCampaignType.map(async t => {
            return await this.request(
              path,
              token,
              type,
              {
                ...otherParams,
                campaignType: t,
              },
              headers
            );
          })
        );

        return {elements: reports.map(r => r.elements).reduce((a, b) => a.concat(b), [])};
      }
    }

    if (res.status !== 200) {
      console.error('Failing request', url, token.access_token, type, otherParams, headers);
      if (json.status === 401) {
        throw new AuthorizationError(json.message);
      }
      throw new CodedError(res.status, json.message);
    }

    return json;
  }

  utmUpdate(datum: any, destinationUrl: string) {
    const utm: any = {};

    datum.destination_url = destinationUrl;
    // destinationUrl not always contains utm data.
    if (destinationUrl && destinationUrl.indexOf('utm_source') > -1) {
      const params = new url.URLSearchParams(url.parse(destinationUrl).query || undefined);
      utm.source = params.get('utm_source');
      utm.medium = params.get('utm_medium');
      utm.campaign = params.get('utm_campaign');
      utm.content = params.get('utm_content');
      utm.term = params.get('utm_term');
    }

    datum.utm = utm;
  }

  async reportDataByFields(
    token: Token,
    type: LinkedInAdsType,
    otherParams: any,
    typeCampaigns?: string
  ): Promise<any[]> {
    let req: any, res: any, report: any[], pivotValue;
    switch (type) {
      case 'account':
      case 'card_index':
      case 'conversion': // projection unsupported URN domain: lla:llaPartnerConversion use join by 'conversion' instead
      case 'serving_location':
      case 'member_company_size':
      case 'member_company_size_campaigns':
        // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads-reporting/ads-reporting?view=li-lms-2022-09&tabs=http#analytics-finder
        req = await this.request('/rest/adAnalytics', token, 'analytics', otherParams, LinkedInApiVersionHeaders);
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );

          let pivotColumnName, pivotColumnValue;
          switch (type) {
            case 'conversion':
              pivotColumnName = 'conversion_urn'; // for conversions join
              pivotColumnValue = datum.pivotValues[0];
              break;
            case 'member_company_size':
            case 'member_company_size_campaigns':
              pivotColumnName = typeCampaigns || type;
              pivotColumnValue = LinkedInAdsCompanySizeMap[datum.pivotValues[0]];
              break;
            default:
              pivotColumnName = type;
              pivotColumnValue = datum.pivotValues[0];
          }
          datum[pivotColumnName] = pivotColumnValue;

          delete datum.dateRange;
          delete datum.pivotValues;

          return {
            date,
            ...datum,
          };
        });
        break;

      case 'member_company':
      case 'member_company_campaigns':
        req = await this.request(
          '/rest/adAnalytics',
          token,
          'analytics',
          {
            ...otherParams,
          },
          LinkedInApiVersionHeaders
        );
        res = req.elements;

        let companiesMap: any = null;
        const companiesIds = new Set();
        res.forEach((r: any) => {
          r.companyId = r.pivotValues[0].split(':')[3];
          companiesIds.add(r.companyId);
        });
        if (companiesIds.size > 0) {
          companiesMap = (
            await Promise.all(
              chunkArray([...companiesIds], 200).map(async companiesIdsChunk => {
                // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/organization-lookup-api?view=li-lms-2022-09&tabs=http#batch-get-non-administered-organizations
                return (
                  await this.request(
                    '/rest/organizationsLookup',
                    token,
                    'shares',
                    `ids=List(${companiesIdsChunk.join(',')})`,
                    {...LinkedInApiVersionHeaders, ...LinkedInApiProtocolVersionHeaders}
                  )
                ).results;
              })
            )
          ).reduce((a, o) => Object.assign(a, o), {});
        }

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );

          pivotValue = companiesMap[datum.companyId];
          datum[typeCampaigns || type] = pivotValue ? pivotValue.localizedName : datum.pivotValues[0];

          delete datum.dateRange;
          delete datum['pivotValues~'];
          delete datum.pivotValues;
          if (datum['pivotValues!']) {
            // in case of decoration error (member_company will be the company URN)
            delete datum['pivotValues!'];
          }

          return {
            date,
            ...datum,
          };
        });
        break;

      case 'company':
        req = await this.request(
          '/rest/adAnalytics',
          token,
          'analytics',
          {
            ...otherParams,
            projection: '(*,elements(*(*,pivotValues*~(name))))',
          },
          LinkedInApiVersionHeaders
        );
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );

          if (datum['pivotValues!']) {
            // remove error field when can't find the name with the projection
            delete datum['pivotValues!'];
            pivotValue = null;
          } else {
            pivotValue = datum['pivotValues~'][0];
          }

          datum[typeCampaigns || type] = pivotValue ? pivotValue.name.localized.en_US : null;
          delete datum.dateRange;
          delete datum.pivotValues;
          delete datum['pivotValues~'];

          return {
            date,
            ...datum,
          };
        });

        break;
      case 'member_job_title':
      case 'member_job_title_campaigns':
        req = await this.request(
          '/rest/adAnalytics',
          token,
          'analytics',
          {
            ...otherParams,
          },
          LinkedInApiVersionHeaders
        );
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );

          datum[`${typeCampaigns || type}_id`] = datum.pivotValues[0].split(':')[3];

          delete datum.dateRange;
          delete datum.pivotValues;

          return {
            date,
            ...datum,
          };
        });

        break;
      case 'member_industry':
      case 'member_seniority':
      case 'member_job_function':
      case 'member_industry_campaigns':
      case 'member_seniority_campaigns':
      case 'member_job_function_campaigns':
        req = await this.request(
          '/rest/adAnalytics',
          token,
          'analytics',
          {
            ...otherParams,
          },
          LinkedInApiVersionHeaders
        );
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );
          datum[`${typeCampaigns || type}_id`] = datum.pivotValues[0].split(':')[3];

          delete datum.dateRange;
          delete datum.pivotValues;

          return {
            date,
            ...datum,
          };
        });
        break;

      case 'member_country':
      case 'member_region':
      case 'member_county':
      case 'member_country_campaigns':
      case 'member_region_campaigns':
      case 'member_county_campaigns':
        req = await this.request(
          '/rest/adAnalytics',
          token,
          'analytics',
          {
            ...otherParams,
            pivot:
              type === 'member_county' || type === 'member_county_campaigns'
                ? otherParams.pivot
                : otherParams.pivot + '_V2',
          },
          LinkedInApiVersionHeaders
        );
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );

          const geo_id = datum.pivotValues[0].split(':')[3];

          delete datum.dateRange;
          delete datum.pivotValues;

          return {
            date,
            geo_id,
            [typeCampaigns || type]: '', // important for formatReportData to figure out geoType
            ...datum,
          };
        });
        break;

      case 'campaign':
        req = await this.request(
          '/rest/adAnalytics',
          token,
          'analytics',
          {
            ...otherParams,
            projection: '(*,elements(*(*,pivotValues*~(campaignGroup))))',
          },
          LinkedInApiVersionHeaders
        );
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );

          const campaign_urn = datum.pivotValues[0];

          pivotValue = datum['pivotValues~'][0];
          const campaigngroup_urn = pivotValue.campaignGroup;
          delete datum.dateRange;
          delete datum.pivotValues;
          delete datum['pivotValues~'];

          return {
            campaign_urn,
            campaigngroup_urn,
            date,
            ...datum,
          };
        });
        break;

      case 'campaign_group':
        req = await this.request(
          '/rest/adAnalytics',
          token,
          'analytics',
          {
            ...otherParams,
          },
          LinkedInApiVersionHeaders
        );
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );
          const campaigngroup_urn = datum.pivotValues[0];

          delete datum.dateRange;
          delete datum.pivotValues;

          return {
            date,
            campaigngroup_urn,
            ...datum,
          };
        });
        break;

      case 'creative': // used for "SHARE" report too (using share_urn dimension
        req = await this.request('/rest/adAnalytics', token, 'analytics', otherParams, LinkedInApiVersionHeaders);
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );

          const creative_urn = datum.pivotValues[0];

          delete datum.dateRange;
          delete datum.pivotValues;

          return {
            date,
            creative_urn,
            ...datum,
          };
        });
        break;

      default:
        throw new Error('Must supply type');
    }

    return report;
  }

  buildData(data: any[][], indexFields: string[]): any[] {
    const results: Dictionary = {};
    const indexKey = (datum: any) => indexFields.map(i => datum[i]).join('_');

    data.forEach(d => {
      d.forEach(o => {
        if ('costInLocalCurrency' in o) {
          // You should consider changing 'linkedin_ads_campaign - costInLocalCurrency' to be a text field. Parsing as a number does not retain its value - '21.4400000000000026402' is not equal to '21.44'
          o.costInLocalCurrency = Number(o.costInLocalCurrency);
        }

        const iKey = indexKey(o);
        if (!(iKey in results)) {
          results[iKey] = o;
        } else {
          results[iKey] = {...results[iKey], ...o};
        }
      });
    });

    return Object.values(results);
  }

  async reportData(
    account: LinkedInAccount,
    dateRange: DateRange,
    config: LinkedInAdsReportDataConfig
  ): Promise<DataResponse> {
    const adAccount = (account.accounts || []).find(a => this.buildURN('account', a.id) === config.account_urn);
    if (!adAccount) {
      throw new UnrecoverableError('Ad account not found');
    }

    // dimensions tables
    switch (config.type) {
      case 'functions':
      case 'industries':
      case 'seniorities':
      case 'titles':
        const dictionary = await this.provider.dictionary(account.token, config.type);
        return new DataResponse(
          Object.entries(dictionary).map(([k, v]) => {
            const type = LinkedInAdsReverseDictionary[config.type];
            return {
              [`${type}_id`]: k.split(':')[3],
              [`${type}`]: v,
            };
          })
        );
      case 'campaigngroups_dimensions':
        const campaigngroupsReq = await this.campaigngroups(account.token, adAccount.id);
        const campaigngroups = campaigngroupsReq.map(c => ({
          campaigngroup: {
            urn: this.buildURN('campaigngroup', c.id),
            name: c.name,

            start_date: new Date(c.runSchedule.start),
            end_date: c.runSchedule.end ? new Date(c.runSchedule.end) : null,

            created_date: new Date(c.changeAuditStamps.created.time),
            lastModified_date: new Date(c.changeAuditStamps.lastModified.time),

            totalBudget: c.totalBudget,

            status: c.status,
          },
        }));

        return new DataResponse(campaigngroups);
      case 'campaigns_dimensions':
        const campaignsReq = await this.campaigns(account.token, adAccount.id);
        const campaigns = campaignsReq.map(c => ({
          campaigngroup_urn: c.campaignGroup,
          objective: c.objectiveType, // keep name as old version
          campaign: {
            urn: this.buildURN('campaign', c.id),
            name: c.name,
            type: c.type,

            start_date: new Date(c.runSchedule.start),
            end_date: c.runSchedule.end ? new Date(c.runSchedule.end) : null,

            created_date: new Date(c.changeAuditStamps.created.time),
            lastModified_date: new Date(c.changeAuditStamps.lastModified.time),

            totalBudget: c.totalBudget,
            dailyBudget: c.dailyBudget,
            unitCost: c.unitCost,
            costType: c.costType,

            status: c.status,
          },
        }));

        return new DataResponse(campaigns);
      case 'creatives_dimensions':
        const adAccountCampaigns = adAccount.campaigns ? Object.keys(adAccount.campaigns) : [];
        let creativesByCampaign = (
          await Promise.all(
            adAccountCampaigns.map(async campaign => {
              const creatives = await this.creatives(account.token, campaign);

              // set legacy type
              creatives.forEach(c => {
                // No creative types in the new Creatives API, using legacy types of adCreativesV2 API
                if (c.content?.textAd) {
                  c.type = 'TEXT_AD';
                }
                if (c.content?.reference && c.content.reference.includes(':share:')) {
                  c.type = 'SPONSORED_STATUS_UPDATE';
                }
                if (c.content?.reference && c.content.reference.includes(':adInMailContent:')) {
                  c.type = 'SPONSORED_INMAILS';
                }
                if (c.content?.reference && c.content.reference.includes(':ugcPost:')) {
                  c.type = 'SPONSORED_VIDEO';
                }
                if (c.content?.spotlight) {
                  c.type = 'SPOTLIGHT_V2';
                }
                if (c.content?.jobs) {
                  c.type = 'JOBS_V2';
                }
                if (c.content?.follow) {
                  c.type = 'FOLLOW_COMPANY_V2';
                }
              });

              // inMail - collect and fetch inMail creatives data - projection unsupported - 'Unsupported URN domain: li:adInMailContent'
              const inMailUrns = creatives
                .filter(c => c.type === 'SPONSORED_INMAILS')
                .map(c => c.content.reference)
                .map(encodeURIComponent); // inMail id
              let inMail: any = {};
              if (inMailUrns.length > 0) {
                try {
                  // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/advertising-targeting/version/message-ads-integrations?view=li-lms-2023-01&tabs=http#batch-get-inmail-content
                  inMail = (
                    await this.request(
                      '/rest/inMailContents',
                      account.token,
                      'analytics',
                      `ids=${inMailUrns.join('&ids=')}`,
                      LinkedInApiVersionHeaders
                    )
                  ).results;
                } catch (e) {
                  console.error(e);
                  // Internal Server Error (Cannot fetch this InMailContent because it contains an empty sender. INMAILCONTENT_EMPTY_SENDER)
                }
              }

              // posts - collect and fetch promoted posts data (projection was going into daily limit in the legacy API)
              const posts = new Set<string>();
              creatives.forEach(c => {
                if (
                  c.content?.reference &&
                  (c.content.reference.includes(':share:') || c.content.reference.includes(':ugcPost:'))
                ) {
                  posts.add(c.content.reference);
                }
              });

              let postsMap: any = {};
              const encodedPosts = [...posts].filter(Boolean).map(s => encodeURIComponent(s));
              if (encodedPosts.length > 0) {
                await Promise.all(
                  chunkArray(encodedPosts, 90).map(async chunk => {
                    // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/posts-api?view=li-lms-2022-10&tabs=http#batch-get-posts
                    const chunkRes = await this.request(
                      '/rest/posts',
                      account.token,
                      'shares',
                      `ids=List(${chunk.join(',')})`,
                      {
                        ...LinkedInApiVersionHeaders,
                        ...LinkedInApiProtocolVersionHeaders,
                        'X-RestLi-Method': 'BATCH_GET',
                      }
                    );
                    postsMap = {...postsMap, ...chunkRes.results};
                  })
                );
              }

              let entity, destinationUrl;
              const formattedCreatives = creatives.map(c => {
                const datum: any = {}; // collect creative dimensions

                switch (c.type) {
                  case 'TEXT_AD':
                    entity = c.content.textAd;
                    datum.creative_name = entity.headline;
                    datum.title = entity.headline;
                    datum.text = entity.description;

                    datum.media_urn = c.content.textAd.image;

                    destinationUrl = entity.landingPage;
                    this.utmUpdate(datum, destinationUrl);

                    break;
                  case 'SPONSORED_STATUS_UPDATE':
                    datum.share_urn = c.content.reference;

                    entity = datum.share_urn ? postsMap[datum.share_urn] : null;
                    if (entity) {
                      datum.creative_name = entity.adContext?.dscName;
                      datum.title =
                        entity.content?.article?.title ||
                        entity.content?.carousel?.cards[0].media.title ||
                        datum.creative_name;
                      datum.text = entity.commentary;

                      datum.media_urn =
                        entity?.textAd?.media?.id ||
                        entity.content?.article?.thumbnail ||
                        entity.content?.carousel?.cards[0].media.id;

                      destinationUrl = entity.content?.contentLandingPage || entity.contentLandingPage;
                      this.utmUpdate(datum, destinationUrl);
                    }

                    break;
                  case 'SPONSORED_INMAILS':
                    entity = inMail[c.content.reference];
                    if (entity) {
                      datum.creative_name = entity.name;
                      datum.title = `${entity.name} - ${entity.subject} (${entity.id})`;

                      destinationUrl = entity.subContent
                        ? entity.subContent[Object.keys(entity.subContent)[0]].action
                        : null;
                      this.utmUpdate(datum, destinationUrl);
                    }
                    break;
                  case 'SPONSORED_VIDEO':
                    datum.ugc_urn = c.content.reference;
                    entity = datum.ugc_urn ? postsMap[datum.ugc_urn] : null;

                    if (entity) {
                      datum.creative_name = entity.adContext?.dscName;
                      datum.title = entity.content?.media?.title;
                      datum.text = entity.commentary;

                      destinationUrl = entity.contentLandingPage;
                      this.utmUpdate(datum, destinationUrl);
                    }

                    break;
                  case 'SPOTLIGHT_V2':
                    entity = c.content.spotlight;
                    datum.creative_name = entity.headline;
                    datum.title = entity.headline;
                    datum.text = entity.description;

                    destinationUrl = entity.landingPage;
                    this.utmUpdate(datum, destinationUrl);

                    break;
                  case 'JOBS_V2':
                    entity = c.content.jobs;
                    datum.creative_name = entity.organizationName;
                    datum.title = entity.organizationName;
                    datum.text = Object.values(entity.headline)[0];

                    break;
                  case 'FOLLOW_COMPANY_V2':
                    entity = c.content.follow;
                    datum.creative_name = entity.organizationName;
                    datum.title = entity.organizationName;
                    datum.text = `${Object.values(entity.description)[0]}, ${Object.values(entity.headline)[0]}`;

                    break;
                }

                return {
                  campaign_urn: c.campaign,
                  creative: {
                    urn: c.id,

                    created_date: new Date(c.createdAt),
                    lastModified_date: new Date(c.lastModifiedAt),

                    status: c.intendedStatus,
                    type: c.type,
                  },
                  ...datum,
                };
              });

              return formattedCreatives;
            })
          )
        ).reduce((a, b) => a.concat(b), []);

        // collect images urns and update the creative with thumbnail
        let images: Dictionary = {};
        const imagesUrns: Set<string> = new Set(creativesByCampaign.map(c => c.media_urn).filter(Boolean));
        if (imagesUrns.size > 0) {
          await Promise.all(
            chunkArray([...imagesUrns], 80).map(async imagesChunk => {
              try {
                // some images are not reachable because of permissions issues ("Invalid asset owner urn") https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/images-api?view=li-lms-2023-01&tabs=http#permissions-1
                // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/images-api?view=li-lms-2023-01&tabs=http#batch-get-images
                const imagesReq = await this.request(
                  '/rest/images',
                  account.token,
                  'ugc_videoAnalytics',
                  `ids=List(${imagesChunk.map(encodeURIComponent).join(',')})`,
                  {...LinkedInApiVersionHeaders, ...LinkedInApiProtocolVersionHeaders}
                );
                images = {...images, ...imagesReq.results};
              } catch (e) {
                console.warn(e);
              }
            })
          );
        }

        creativesByCampaign = creativesByCampaign.map(datum => {
          if (datum.media_urn in images) {
            datum.thumbnail = images[datum.media_urn].downloadUrl;
          }

          return datum;
        });

        return new DataResponse(creativesByCampaign);
      case 'conversions_dimensions':
        const conversionsReq = await this.conversions(account.token, adAccount.id);

        const conversions = conversionsReq.map(c => ({
          conversion: {
            urn: c.urn,
            name: c.name,

            created_date: new Date(c.created),
            lastModified_date: new Date(c.lastModified),

            type: c.type,
            attributionType: c.attributionType,
          },
        }));

        return new DataResponse(conversions);
    }

    // reports tables
    const today = new Date();
    let earliest = null;

    let isCampaigns = false;

    const type = (config.type as any).toUpperCase();

    let availableFields: string[] = LinkedInAdsMetrics;

    const timeGranularity = config.fields && !config.fields.includes('date') ? 'ALL' : 'DAILY'; // support 'ALL' for unique metrics #2210

    // data availability
    switch (config.type) {
      case 'geo_resolver_country':
      case 'geo_resolver_region':
      case 'geo_resolver_county':
        return new DataResponse([]);
      // Non-Demographic DAILY: 10 years
      case 'company':
      case 'account':
      case 'campaign':
      case 'creative':
      case 'campaign_group':
      case 'conversion':
      case 'serving_location':
      case 'card_index':
        earliest = new Date(today.getTime() - 365 * 10 * dayTime);
        availableFields = availableFields.concat(LinkedInAdsNonDemographicMetrics);
        break;
      // TODO if run OK - add as live fields to the account table and delete these tables (2020-06-23)
      case 'member_company_size':
      case 'member_industry':
      case 'member_seniority':
      case 'member_job_title':
      case 'member_job_function':
      case 'member_country':
      case 'member_region':
      case 'member_county':
      case 'member_company':

      case 'member_company_size_campaigns':
      case 'member_industry_campaigns':
      case 'member_seniority_campaigns':
      case 'member_job_title_campaigns':
      case 'member_job_function_campaigns':
      case 'member_country_campaigns':
      case 'member_region_campaigns':
      case 'member_county_campaigns':
      case 'member_company_campaigns':
        isCampaigns = config.type.indexOf('campaigns') > -1; // Boolean true if it campaigns report
        earliest = new Date(today.getTime() - 2 * yearTime);
        break;
    }

    if (earliest) {
      if (dateRange.start < earliest) {
        dateRange.start = earliest;
      }
      if (dateRange.start > dateRange.end) {
        return new DataResponse([]);
      }
    }

    const otherParams: any = {
      q: 'analytics',
      pivot: type,
      timeGranularity,
      ...this.dateFormat(dateRange.start, 'start'),
      ...this.dateFormat(dateRange.end, 'end'),
      accounts: [config.account_urn],
    };

    // build breakdowns by campaigns params
    let typeCampaigns: any = null;
    if (isCampaigns) {
      const typeCampaignsArray = type.split('_');
      typeCampaignsArray.pop();
      typeCampaigns = typeCampaignsArray.join('_');

      // otherParams change
      otherParams.pivot = typeCampaigns;
      otherParams.campaigns = [config.campaign_urn];

      typeCampaigns = typeCampaigns.toLowerCase();
    }

    const requestFields = subsetFields(availableFields, config.fields);

    const indexFields = ['date']; // indexes for building the results objects
    indexFields.push(LinkedInAdsReportKey[config.type] || typeCampaigns || config.type);
    let data: any[][];
    const dif = moment(dateRange.end).diff(moment(dateRange.start), 'days') + 1;

    if (dif > 28) {
      const chunks = chunkArray(requestFields, 18)
        .map(fieldsChunk => {
          otherParams.fields = fieldsChunk.concat(LinkedInAdsRequiredFields).join(',');
          return splitDateRange(dateRange, Math.round(dif / 14)).map(range => {
            return {
              ...otherParams,
              ...this.dateFormat(range.start, 'start'),
              ...this.dateFormat(range.end, 'end'),
            };
          });
        })
        .flat();

      data = await Promise.all(
        chunks.map(async otherParamsChunk => {
          return await this.reportDataByFields(account.token, config.type, otherParamsChunk, typeCampaigns);
        })
      );
    } else {
      // split report to 20 fields per request (dateRang + PivotValues + 18 metrics)
      data = await Promise.all(
        chunkArray(requestFields, 18).map(async fieldsChunk => {
          otherParams.fields = fieldsChunk.concat(LinkedInAdsRequiredFields).join(',');
          return await this.reportDataByFields(account.token, config.type, otherParams, typeCampaigns);
        })
      );
    }

    let report = this.buildData(data, indexFields);

    report = report.map(datum => ({...datum, currency: adAccount.currency})); // add account currency to the row ( because of enabling select multiple accounts with different currencies)

    if (isCampaigns) {
      return new DataResponse(report.map(datum => ({...datum, campaign_urn: config.campaign_urn})));
    } else {
      return new DataResponse(report);
    }
  }

  queries(account: LinkedInAccount, dateRange?: DateRange): Dictionary<any[]> {
    const accounts = account.accounts || [];

    const configs = accounts.map(a => ({account_urn: this.buildURN('account', a.id)}));

    const configsCampaigns = accounts
      .map(a => {
        const accountCampaigns = a.campaigns;
        if (accountCampaigns) {
          let campaigns = [];
          if (dateRange) {
            // query active and completed campaigns that are in the requested date range
            campaigns = Object.keys(accountCampaigns)
              .filter(c => accountCampaigns[c])
              .filter(c => {
                const campaignStart = accountCampaigns[c][0];
                const campaignEnd = accountCampaigns[c][1];
                const dateRangeStart = dateRange.start.getTime();
                const dateRangeEnd = dateRange.end.getTime();

                return (
                  (campaignStart >= dateRangeStart && campaignStart <= dateRangeEnd) || // for both
                  (!campaignEnd && campaignStart < dateRangeStart) || // active campaigns
                  (campaignEnd && campaignStart < dateRangeStart && campaignEnd >= dateRangeStart) // completed campaigns;
                );
              });
          } else {
            // query only active campaigns
            campaigns = Object.keys(accountCampaigns).filter(c => accountCampaigns[c] && !accountCampaigns[c][1]);
          }

          return campaigns.map(c => ({
            account_urn: this.buildURN('account', a.id),
            campaign_urn: this.buildURN('campaign', c),
          }));
        } else {
          return [];
        }
      })
      .reduce((a, b) => a.concat(b), []);

    const tasks: Dictionary<Omit<LinkedInAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    linkedInAdsTypes.forEach(t => (tasks[t] = configs));
    linkedInAdsByCampaignTypes.forEach(t => (tasks[t] = configsCampaigns));

    // hack for dictionary tables - run only for Morgan
    if (account.id === 'GCT-4Fj2RS') {
      linkedInAdsDictionaryTypes.forEach(t => (tasks[t] = [{account_urn: this.buildURN('account', accounts[0].id)}]));
    }

    return tasks;
  }

  async formatReportData(data: Dictionary[], account: ProviderAccountDocument) {
    if (data.length === 0) {
      return [];
    }

    // if there are rows with geo_id and the member_country/member_region null collect them and resolve
    // determine if in geo report and which geo resolver table
    const geoType =
      'member_country' in data[0]
        ? 'member_country'
        : 'member_region' in data[0]
        ? 'member_region'
        : 'member_county' in data[0]
        ? 'member_county'
        : null;
    if (geoType) {
      // geo resolver id to name
      const geoIds = new Set<string>();
      data.forEach((datum: any) => {
        if (!datum[geoType]) {
          geoIds.add(datum.geo_id);
        }
      });

      const geoResolver: Dictionary = (
        await Promise.all(
          chunkArray([...geoIds], 150).map(async geoIdsChunk => {
            // https://docs.microsoft.com/en-us/linkedin/shared/references/v2/standardized-data/locations/geo#supported-methods
            const geo = await this.request(
              '/v2/geo',
              account.token,
              'geo',
              `ids=List(${geoIdsChunk.join(',')})`,
              LinkedInApiProtocolVersionHeaders
            );
            return geo.results;
          })
        )
      ).reduce((a, o) => Object.assign(a, o), {});

      // update data with geo name
      for (const datum of data) {
        if (datum.geo_id in geoResolver) {
          datum[geoType] = geoResolver[datum.geo_id].defaultLocalizedName.value;
        }
      }

      // update db with new geo entities
      const dataFreshness = mysqlDate(new Date());
      const geo = Object.entries(geoResolver).map(([key, value]) => {
        const geoName = value.defaultLocalizedName.value;

        return {
          geo_id: value.id,
          [geoType]: geoName,
          dataFreshness,
        };
      });

      const table = `geo_resolver_${geoType.split('_')[1]}`;
      await sql.insert(`linkedin_ads_${table}`, geo);
    }

    return data;
  }

  private adAccountName(adAccount: LinkedInAdsSubAccount, extended: boolean) {
    return extended
      ? `${adAccount.name} (${adAccount.id} - ${adAccount.currency})`
      : `${adAccount.name} (${adAccount.id})`;
  }
}
