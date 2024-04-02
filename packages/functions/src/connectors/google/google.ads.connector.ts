import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {BadRequestError, CodedError, TooManyRequestsError, UnrecoverableError} from '../../utils/errors/errors';
import {Token} from 'simple-oauth2';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {
  googleAdsDemographicsFields,
  googleAdsDemographicsFormat,
  googleAdsDemographicsView,
  googleAdsDimensions,
  googleAdsFields,
  googleAdsGeo,
  googleAdsInsightsReportType,
  googleAdsShoppingFields,
  googleAdsSqlQueries,
} from './google.config';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {flatArrayList} from '../../utils/flat-array/flat-array';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {toShortISO, toYearMonth} from '../../../../shared/utils/date/date';
import {Request} from 'express';
import * as url from 'url';
import {accountsService} from '../../services';

export type GoogleAdsType =
  | 'insights'
  | 'campaigns_insights'
  | 'ad_groups_insights'
  | 'campaigns_dimensions'
  | 'ad_groups_dimensions'
  | 'ads_dimensions'
  | 'assets'
  | 'keywords'
  | 'search'
  | 'geo'
  | 'geotargets_country'
  | 'geotargets_region'
  | 'geotargets_city'
  | 'geotargets_postal_code'
  | 'age'
  | 'gender'
  | 'shopping'
  | 'local_service_leads';

export interface GoogleAdsReportDataConfig extends ReportDataConfig {
  type: GoogleAdsType;
  account_id: string;
  page?: {pageToken: string};
}

export interface GoogleAdsSubAccount {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  loginCustomerId: string;
}

const campaignsDimensionsJoin = {
  isUnique: true,
  keys: ['campaign_id'],
};

const assetJoin = {
  isUnique: true,
  keys: ['asset_id'],
};

const adGroupsDimensionsJoin = {
  isUnique: true,
  keys: ['ad_group_id', 'campaign_id'],
  extra: {
    campaigns_dimensions: campaignsDimensionsJoin,
  },
};

const adsDimensionsJoin = {
  canUseQuery: true,
  isUnique: true,
  keys: ['ad_id', 'ad_group_id', 'campaign_id'],
  extra: {
    ad_groups_dimensions: adGroupsDimensionsJoin,
    assets: assetJoin,
  },
};

const geoCountryJoin = {
  isUnique: true,
  keys: ['country_id'],
};

const geoRegionJoin = {
  isUnique: true,
  keys: ['region_id'],
};

const geoCityJoin = {
  isUnique: true,
  keys: ['city_id'],
};

const geoPostalCodeJoin = {
  isUnique: true,
  keys: ['postal_code_id'],
};

export class GoogleAdsConnector extends DataConnector<GoogleAccount, GoogleOAuthProvider, GoogleAdsReportDataConfig> {
  title = 'Google Ads';
  logoName = 'google/google_a_ds'; // Because of adblockers...

  configMainKey = 'account_id';
  minTaskDays = 31; // #2571 - Nightly crons must go back 31 days to cover the 30-day lookback window for conversions attributed to prior dates.

  dateRangeSensitive = {
    insights: Infinity,
    campaigns_insights: Infinity,
    ad_groups_insights: Infinity,
  };

  dateRangeInvariant = new Set<GoogleAdsType>([
    'campaigns_dimensions',
    'ad_groups_dimensions',
    'ads_dimensions',
    'assets',
    'geotargets_country',
    'geotargets_region',
    'geotargets_city',
    'geotargets_postal_code',
  ]);

  dontFetch = new Set<GoogleAdsType>(['geo', 'age', 'gender', 'shopping']);

  tablesPriority = [
    'campaigns_insights',
    'ad_groups_insights',
    'insights',
    'keywords',
    'search',
    'geotargets_country',
    'geotargets_region',
    'geotargets_city',
  ];

  tablesJoin = {
    insights: {
      ads_dimensions: adsDimensionsJoin,
      ad_groups_dimensions: adGroupsDimensionsJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    ad_groups_insights: {
      ad_groups_dimensions: adGroupsDimensionsJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    campaigns_insights: {
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    keywords: {
      ad_groups_dimensions: adGroupsDimensionsJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    search: {
      ad_groups_dimensions: adGroupsDimensionsJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    ads_dimensions: {
      ad_groups_dimensions: adGroupsDimensionsJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
      assets: assetJoin,
    },
    ad_groups_dimensions: {
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    geo: {
      geotargets_country: geoCountryJoin,
      geotargets_region: geoRegionJoin,
      geotargets_city: geoCityJoin,
      geotargets_postal_code: geoPostalCodeJoin,
      campaigns_dimensions: campaignsDimensionsJoin,
      ad_groups_dimensions: adGroupsDimensionsJoin,
    },
    age: {
      campaigns_dimensions: campaignsDimensionsJoin,
      ad_groups_dimensions: adGroupsDimensionsJoin,
    },
    gender: {
      campaigns_dimensions: campaignsDimensionsJoin,
      ad_groups_dimensions: adGroupsDimensionsJoin,
    },
    shopping: {
      campaigns_dimensions: campaignsDimensionsJoin,
      ad_groups_dimensions: adGroupsDimensionsJoin,
      geotargets_country: geoCountryJoin,
    },
  };

  // Removed because it violate google terms - can't import google ads data by 3-party
  // googleAnalyticsConfig = {
  //   date: [this.dateColumn],
  //   source: ['utm_source'],
  //   medium: ['utm_medium'],
  //   campaign: ['utm_campaign', 'campaign_name'],
  //   adContent: ['utm_content'],
  //   keyword: ['keyword'],
  //   adMatchedQuery: ['search_term'],
  //   adDestinationUrl: ['finalUrl'],
  //   adCost: ['cost'],
  //   adClicks: ['clicks'],
  //   impressions: ['impressions']
  // };

  dataStudioConfig = {
    sourceNames: ['GOOGLE_ADWORDS'],
    appsScriptId: '1r3ycZxBQ3wo1GB6rPWemVF8LTn1O6k9x3luCbLd2dFAOdZhEuLfmq_UA',
    deploymentId: 'AKfycbywotkjttFfGY5_pWS9gaEbSjdwTa_T9TGX5qyyqvC6GWvsjgMznnM_2xl67PejFvM',
    templateId: '654e5d12-ab63-4bde-813f-1063257756a0',
  };

  reportTypes: GoogleAdsType[] = [
    'insights',
    'ad_groups_insights',
    'campaigns_insights',
    'campaigns_dimensions',
    'ad_groups_dimensions',
    'ads_dimensions',
    'assets',
    'keywords',
    'search',
    'geo',
    'geotargets_country',
    'geotargets_region',
    'geotargets_city',
    'geotargets_postal_code',
    'age',
    'gender',
    'shopping',
    'local_service_leads',
  ];

  constructor() {
    super('google_ads', new GoogleOAuthProvider());
  }

  async requestSync(
    path: string,
    token: Token,
    body: any = null,
    method = 'GET',
    headers: Dictionary = {},
    other_params: any = {}
  ): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(
        path,
        token,
        {...pagination.page, ...body},
        method,
        headers,
        other_params
      );
      data = data.concat(response.data.results || []);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(
    path: string,
    token: Token,
    body: any = null,
    method = 'GET',
    headers: Dictionary = {},
    other_params: any = {}
  ): Promise<DataResponse> {
    const url = this.provider.config.api.ads + path + '?' + new URLSearchParams(other_params);

    headers['developer-token'] = this.provider.config.developerToken;
    const authorizationHeader = {authorization: 'Bearer ' + token.access_token, ...headers};

    console.info(
      'Requesting Google Ads',
      JSON.stringify(
        {
          headers,
          url,
          token: token.access_token,
          body,
          method,
        },
        null,
        2
      )
    );

    let res;
    switch (method) {
      case 'GET':
        res = await fetch(url, {headers: {...authorizationHeader}});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: {
            ...authorizationHeader,
            'content-type': 'application/json',
          },
          body: JSON.stringify(body),
          method,
        });
        break;
      default:
        throw new Error('Must supply type');
    }

    const json = await res.json();

    if ('error' in json) {
      console.log('Errored in', url, JSON.stringify(json));

      if (JSON.stringify(json).indexOf('NOT_ADS_USER') !== -1) {
        throw new UnrecoverableError('NOT ADS USER');
      } else if (json.error.details) {
        if (
          json.error.details[0].errors[0].message.indexOf(
            'Cannot select the following segments because at least one unsupported metric is found'
          ) !== -1
        ) {
          throw new BadRequestError(
            'Invalid combination of metrics and dimensions\n' +
              'Report configuration issue - please select a valid combination of dimensions and/or metrics in the property panel.'
          );
        }
        throw new CodedError(json.error.code, json.error.details[0].errors.map((e: any) => e.message).join(','));
      } else {
        console.error(json.error);
        throw new CodedError(json.error.code, json.error.message);
      }
    }

    // pagination
    const extras = [];
    if ('nextPageToken' in json) {
      console.log('In pagination');
      extras.push(new PaginationComplexResponse({pageToken: json.nextPageToken}));
    }
    return new DataResponse(json, extras);
  }

  async subAccounts(token: Token, accountId: string, loginCustomerId: string): Promise<any[]> {
    const query = googleAdsSqlQueries['customers'];
    let accountsReq: any;
    let accounts: any[] = [];
    try {
      accountsReq = await this.requestSync(
        `customers/${accountId}/googleAds:search`,
        token,
        {
          query,
          pageSize: 10000,
        },
        'POST',
        {'login-customer-id': loginCustomerId}
      );
    } catch (error) {
      if (
        error.message.indexOf("The customer can't be used because it isn't enabled.") !== -1 ||
        error.message.indexOf(
          "The customer account can't be accessed because it is not yet enabled or has been deactivated."
        ) !== -1
      ) {
        console.error(`The customer can't be used because it isn't enabled. account id - ${accountId}`);
        return [];
      } else if (
        error.code === 401 &&
        error.message.indexOf(
          "An account administrator changed this account's authentication settings. To access this Google Ads account, enable 2-Step Verification in your Google account at https://www.google.com/landing/2step"
        ) !== -1
      ) {
        return [];
      } else {
        throw new Error(error);
      }
    }

    const accountsFilterManger = accountsReq
      .map((a: any) => a.customerClient)
      .filter((a: any) => !(a.manager && a.level === '0')); // filter out root manager
    accounts = await Promise.all(
      accountsFilterManger.map(async (a: any) => {
        if (a.manager) {
          return this.subAccounts(token, a.id, loginCustomerId); // recursive call
        }
        return {...a, loginCustomerId};
      })
    );

    return flatArrayList(accounts);
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;

      const allAccounts: GoogleAdsSubAccount[] = (req as any).accountSnapshot.get('adsAccounts') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these google ads accounts. Please reconnect. | ');
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    schema.push({
      name: 'currency',
      tables: this.reportTypes,
      label: 'Currency',
      description: 'The currency of the account',
      dataType: 'STRING',
      dependencies: [this.configMainKey],
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    });

    return schema;
  }

  async formatReportData(data: Dictionary[], account?: GoogleAccount, config?: any) {
    if (account && config && config.fields.includes('currency')) {
      const allAccounts: GoogleAdsSubAccount[] = account.adsAccounts || [];

      const currencies: Dictionary = {};
      allAccounts.map(a => (currencies[a.id] = a.currency));

      data.forEach(datum => (datum['currency'] = currencies[datum[this.configMainKey]]));
    }

    return data;
  }

  async accounts(token: Token): Promise<GoogleAdsSubAccount[]> {
    let accessibleCustomers: any;
    try {
      accessibleCustomers = await this.request('customers:listAccessibleCustomers', token);
    } catch (error) {
      if (error.message === 'NOT ADS USER') {
        return [];
      } else {
        throw new Error(error);
      }
    }

    if (accessibleCustomers.data.resourceNames) {
      const accessibleCustomersIds = accessibleCustomers.data.resourceNames.map((a: string) => a.split('/')[1]);
      const accounts: any[] = await Promise.all(
        accessibleCustomersIds.map((accountId: string) => {
          return this.subAccounts(token, accountId, accountId);
        })
      );
      const reducedAccounts = flatArrayList(accounts);
      const reducedAccountsWithoutMangers = reducedAccounts
        .filter((a: any) => !a.manager && a.status === 'ENABLED')
        .map((a: any) => ({
          id: a.id,
          name: a.descriptiveName ? a.descriptiveName : a.id,
          currency: a.currencyCode,
          timezone: a.timeZone,
          loginCustomerId: a.loginCustomerId,
        }));

      // reducedAccountsWithoutMangers can contain duplicate accounts from different sources
      const uniqueAccounts: Dictionary = {};
      reducedAccountsWithoutMangers.forEach(a => (uniqueAccounts[a.id] = a));
      return Object.values(uniqueAccounts);
    } else {
      // account don't have customers
      return [];
    }
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.adsAccounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    let accounts = account.adsAccounts || [];
    if (isTasker || !('adsAccounts' in account)) {
      // update config only in the daily task because of quota
      try {
        accounts = await this.accounts(account.token);
      } catch (e) {
        console.error(e);
        if (e.message.includes('Too many requests')) {
          throw new TooManyRequestsError(e);
        }
        throw new BadRequestError(e);
      }

      const timezone = account.dontOverrideTZ ? account.timezone : accounts.length ? accounts[0].timezone : null;
      await accountsService.update(this.provider.id(account), {
        adsAccounts: accounts,
        timezone: timezone, // The nightly cron tasks do not currently run according to the sub-account timezone. when they will run so, remove this line.
      });
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Account',
        helpText: 'Select the account you want to report on',
        options: accounts.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
    ];
  }

  utmUpdate(datum: any, utmUrl: string) {
    const utm: any = {};
    // destinationUrl not always contains utm data.
    if (utmUrl && utmUrl.indexOf('utm_source') > -1) {
      const queryParams = 'adgroup_name' in datum ? utmUrl : url.parse(utmUrl).query;
      const params = new url.URLSearchParams(queryParams || undefined);
      utm.source = params.get('utm_source');
      utm.medium = params.get('utm_medium');
      utm.campaign = params.get('utm_campaign');
      utm.content = params.get('utm_content');
      utm.term = params.get('utm_term');
    }

    datum.utm = utm;
  }

  camelToSnakeCase(obj: any) {
    const fixed: any = {};
    if (obj) {
      Object.keys(obj).forEach((key: string) => {
        const camelToSnakeCase = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
        fixed[camelToSnakeCase] = obj[key];
      });
    }
    return fixed;
  }

  rewriting(fields: string[]): string[] {
    return fields.map((f: string) => (f in googleAdsDimensions ? googleAdsDimensions[f] : 'metrics.' + f));
  }

  // Priority by order in this dictionary
  requestLevelAndFields(fields: string[]): {table: string; fields: Set<string>} {
    const breakdowns: string[] = fields.filter(f => f.startsWith('segments'));
    const types: Dictionary<string[]> = googleAdsFields;
    const subsetTypes: Dictionary<string[]> = {};

    Object.entries(types).forEach(([type, f]) => (subsetTypes[type] = subsetFields(f, fields)));
    const allFields: Set<string> = new Set(flatArrayList(Object.values(subsetTypes)));
    if (allFields.size === 0) {
      return {table: 'customer', fields: allFields.add('customer.id')};
    } else {
      const availableTypes = Object.keys(types).filter(t => subsetTypes[t].length === allFields.size);
      if (availableTypes.length === 0) {
        throw new BadRequestError(
          'Invalid combination of metrics and dimensions\n' +
            'Report configuration issue - please select a valid combination of dimensions and/or metrics in the property panel.'
        );
      }
      return {table: availableTypes[0], fields: new Set([...allFields, ...breakdowns])};
    }
  }

  buildLabels(labelsLevel: [], labelsResources: Dictionary<string>) {
    const labels: string[] = [];
    labelsLevel.forEach((label: string) => {
      labels.push(labelsResources[label.split('/')[3]]);
    });
    return labels.join(', ');
  }

  buildCost(datum: any) {
    if (datum.metrics && datum.metrics.costMicros) {
      datum.metrics.cost = datum.metrics.costMicros / 1000000;
      delete datum.metrics.costMicros;
    }
  }

  async reportData(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleAdsReportDataConfig
  ): Promise<DataResponse> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    if (!account.adsAccounts) {
      throw new BadRequestError('Account has no Google Ads accounts. Please reconnect. | ');
    }

    const adsAccount = account.adsAccounts.find(a => a.id === config.account_id);
    if (!adsAccount) {
      throw new BadRequestError('Account not found');
    }

    let req: any, report: any[], res: any, query;
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const labelsResources: Dictionary = {};

    const reportQuery = (query: string, page = config.page) => {
      return this.request(
        `customers/${config.account_id}/googleAds:search`,
        account.token,
        {
          query,
          ...page,
          pageSize: 10000,
        },
        'POST',
        {'login-customer-id': adsAccount.loginCustomerId}
      );
    };

    switch (config.type) {
      case 'campaigns_dimensions':
      case 'ad_groups_dimensions':
      case 'ads_dimensions':
      case 'keywords':
        const labelQuery = 'SELECT label.id, label.name FROM label';
        const labelsRes = (await reportQuery(labelQuery, {} as any)).data.results || [];
        labelsRes.forEach((l: any) => {
          labelsResources[l.label.id] = l.label.name;
        });
    }

    switch (config.type) {
      case 'insights':
      case 'ad_groups_insights':
      case 'campaigns_insights':
        let requestedTable = googleAdsInsightsReportType[config.type];
        let requestedFields: any[] = Array.from(googleAdsFields[requestedTable]);

        if (config.fields) {
          const rewrittenFields = this.rewriting(config.fields);
          const obj = this.requestLevelAndFields(rewrittenFields);
          requestedTable = obj.table;
          requestedFields = Array.from(obj.fields);
        }

        if (!config.fields) {
          requestedFields.push('segments.date');
        }

        query = `SELECT ${requestedFields.join(
          ', '
        )} FROM ${requestedTable} WHERE segments.date BETWEEN '${start}' AND '${end}'`;
        req = await reportQuery(query);
        res = req.data.results || [];

        report = res.map((datum: any) => {
          this.buildCost(datum);

          const d = datum.segments
            ? datum.segments.date
              ? datum.segments.date
              : datum.segments.month
              ? datum.segments.month
              : start
            : start; // month granularity handling #2485
          const fixed: any = {
            ...datum.segments,
            date: d,
            month: toYearMonth(d),
            ad_id: datum.adGroupAd ? datum.adGroupAd.ad.id : null,
            campaign_id: datum.campaign ? datum.campaign.id : null,
            ad_group_id: datum.adGroup ? datum.adGroup.id : null,
            targetROAS: datum.campaign
              ? datum.campaign.targetRoas
                ? datum.campaign.targetRoas.targetRoas
                : datum.campaign.maximizeConversionValue
                ? datum.campaign.maximizeConversionValue.targetRoas
                : null
              : null,
          };
          return {...fixed, ...this.camelToSnakeCase(datum.metrics)};
        });

        // TODO superMetrics have - advertisingChannelSubType, Start date etc. (dimensions)
        // TODO D.S have - affiliate, assets etc. (dimensions)

        // generate null rows for dates that not in the report
        if (!config.page) {
          // padding only on first page with start and end date
          report = report.concat([
            {date: start, month: toYearMonth(dateRange.start)},
            {date: end, month: toYearMonth(dateRange.end)},
          ]);
        }

        return new DataResponse(report, req.extras);
      case 'campaigns_dimensions':
        req = await reportQuery(googleAdsSqlQueries[config.type]);
        res = req.data.results || [];

        report = res.map((datum: any) => ({
          campaign_id: datum.campaign.id,
          campaign_name: datum.campaign.name,
          campaign_status: readableName(datum.campaign.status),
          servingStatus: readableName(datum.campaign.servingStatus),
          advertisingChannelType: readableName(datum.campaign.advertisingChannelType),
          bidingStrategyType: readableName(datum.campaign.biddingStrategyType),
          optimizationScore: datum.campaign.optimizationScore,
          budget: datum.campaignBudget
            ? (datum.campaignBudget.amountMicros || datum.campaignBudget.totalAmountMicros) / 1000000
            : null,
          targetCPA: datum.campaign.targetCpa ? datum.campaign.targetCpa.targetCpaMicros / 1000000 : null,
          targetROAS:
            datum.campaign.biddingStrategyType === 'TARGET_ROAS' && datum.campaign.targetRoas
              ? datum.campaign.targetRoas.targetRoas
              : datum.campaign.biddingStrategyType === 'MAXIMIZE_CONVERSION_VALUE' &&
                datum.campaign.maximizeConversionValue
              ? datum.campaign.maximizeConversionValue.targetRoas
              : null,
          campaignLabels: datum.campaign.labels ? this.buildLabels(datum.campaign.labels, labelsResources) : null,
        }));
        return new DataResponse(report, req.extras);

      case 'ad_groups_dimensions':
        req = await reportQuery(googleAdsSqlQueries[config.type]);
        res = req.data.results || [];

        report = res.map((datum: any) => {
          const adGroupData: any = {
            campaign_id: datum.campaign.id,
            ad_group_id: datum.adGroup.id,
            adgroup_name: datum.adGroup.name,
            adRotationMode: datum.adGroup.adRotationMode,
            adgroup_status: datum.adGroup.status,
            adgroup_type: datum.adGroup.type,
            trackingUrlTemplate: datum.adGroup.trackingUrlTemplate,
            adGroupLabels: datum.adGroup.labels ? this.buildLabels(datum.adGroup.labels, labelsResources) : null,
          };

          this.utmUpdate(adGroupData, adGroupData.trackingUrlTemplate);
          return adGroupData;
        });

        return new DataResponse(report, req.extras);

      case 'assets':
        req = await reportQuery(googleAdsSqlQueries[config.type]);
        res = req.data.results || [];

        report = res
          .filter((datum: any) => datum.asset.imageAsset)
          .map((a: any) => ({
            asset_id: a.asset.id,
            assetImageUrl: a.asset.imageAsset.fullSize.url,
          }));

        return new DataResponse(report, req.extras);

      case 'ads_dimensions':
        req = await reportQuery(googleAdsSqlQueries[config.type]);
        res = req.data.results || [];

        report = res.map((datum: any) => {
          const adData: any = {
            ad_id: datum.adGroupAd.ad.id,
            ad_group_id: datum.adGroup.id,
            campaign_id: datum.campaign.id,
            ad_status: datum.adGroupAd.status,
            ad_type: datum.adGroupAd.ad.type,
            approvalStatus: datum.adGroupAd.policySummary.approvalStatus,
            adStrength: datum.adGroupAd.adStrength,
            finalUrl: datum.adGroupAd.ad.finalUrls ? datum.adGroupAd.ad.finalUrls[0] : null,
            displayUrl: datum.adGroupAd.ad.displayUrl,
            adLabels: datum.adGroupAd.labels ? this.buildLabels(datum.adGroupAd.labels, labelsResources) : null,
          };

          this.utmUpdate(adData, adData.finalUrl);

          switch (adData.ad_type) {
            case 'TEXT_AD':
              if (datum.adGroupAd.ad.textAd) {
                adData.headline1 = datum.adGroupAd.ad.textAd.headline;
                adData.description1 = datum.adGroupAd.ad.textAd.description1;
                adData.description2 = datum.adGroupAd.ad.textAd.description2;
                adData.ad_name = adData.headline1;
              }
              break;

            case 'IMAGE_AD':
              if (datum.adGroupAd.ad.imageAd) {
                adData.ad_name = datum.adGroupAd.ad.imageAd.name === '' ? datum.adGroupAd.ad.name : '';
                adData.imageUrl = datum.adGroupAd.ad.imageAd.imageUrl;
                adData.previewImageUrl = datum.adGroupAd.ad.imageAd.previewImageUrl;
                // imageAd_mimeType= datum.adGroupAd.ad.imageAd.mimeType;
              }
              break;

            case 'EXPANDED_TEXT_AD':
              if (datum.adGroupAd.ad.expandedTextAd) {
                adData.headline1 = datum.adGroupAd.ad.expandedTextAd.headlinePart1;
                adData.headline2 = datum.adGroupAd.ad.expandedTextAd.headlinePart2;
                adData.headline3 = datum.adGroupAd.ad.expandedTextAd.headlinePart3;
                adData.description1 = datum.adGroupAd.ad.expandedTextAd.description;
                adData.description2 = datum.adGroupAd.ad.expandedTextAd.description2;
                adData.ad_name = adData.headline1;

                if (datum.adGroupAd.ad.expandedTextAd.path1) {
                  adData.displayUrl = `${adData.finalUrl}/${datum.adGroupAd.ad.expandedTextAd.path1}/${
                    datum.adGroupAd.ad.expandedTextAd.path2 || ''
                  }`;
                }
              }
              break;

            case 'VIDEO_TRUEVIEW_DISCOVERY_AD':
              if (datum.adGroupAd.ad.videoAd) {
                adData.headline1 = datum.adGroupAd.ad.videoAd.discovery.headline;
                adData.description1 = datum.adGroupAd.ad.videoAd.discovery.description1;
                adData.description2 = datum.adGroupAd.ad.videoAd.discovery.description2;
                adData.ad_name = adData.headline1;
              }
              break;

            case 'EXPANDED_DYNAMIC_SEARCH_AD':
              if (datum.adGroupAd.ad.expandedDynamicSearchAd) {
                adData.description1 = datum.adGroupAd.ad.expandedDynamicSearchAd.description;
                adData.description2 = datum.adGroupAd.ad.expandedDynamicSearchAd.description2;
                adData.ad_name = adData.description1;
              }
              break;

            case 'RESPONSIVE_DISPLAY_AD':
              if (datum.adGroupAd.ad.responsiveDisplayAd) {
                adData.headline1 = datum.adGroupAd.ad.responsiveDisplayAd.headlines[0]
                  ? datum.adGroupAd.ad.responsiveDisplayAd.headlines[0].text
                  : null;
                adData.headline2 = datum.adGroupAd.ad.responsiveDisplayAd.headlines[1]
                  ? datum.adGroupAd.ad.responsiveDisplayAd.headlines[1].text
                  : null;
                adData.headline3 = datum.adGroupAd.ad.responsiveDisplayAd.headlines[2]
                  ? datum.adGroupAd.ad.responsiveDisplayAd.headlines[2].text
                  : null;
                adData.description1 = datum.adGroupAd.ad.responsiveDisplayAd.descriptions[0]
                  ? datum.adGroupAd.ad.responsiveDisplayAd.descriptions[0].text
                  : null;
                adData.description2 = datum.adGroupAd.ad.responsiveDisplayAd.descriptions[1]
                  ? datum.adGroupAd.ad.responsiveDisplayAd.descriptions[1].text
                  : null;
                adData.ad_name = adData.headline1;
                adData.asset_id = datum.adGroupAd.ad.responsiveDisplayAd.marketingImages
                  ? datum.adGroupAd.ad.responsiveDisplayAd.marketingImages[0].asset.split('/')[3]
                  : null;
              }
              break;

            case 'RESPONSIVE_SEARCH_AD':
              if (datum.adGroupAd.ad.responsiveSearchAd) {
                adData.headline1 = datum.adGroupAd.ad.responsiveSearchAd.headlines[0]
                  ? datum.adGroupAd.ad.responsiveSearchAd.headlines[0].text
                  : null;
                adData.headline2 = datum.adGroupAd.ad.responsiveSearchAd.headlines[1]
                  ? datum.adGroupAd.ad.responsiveSearchAd.headlines[1].text
                  : null;
                adData.headline3 = datum.adGroupAd.ad.responsiveSearchAd.headlines[2]
                  ? datum.adGroupAd.ad.responsiveSearchAd.headlines[2].text
                  : null;
                adData.description1 = datum.adGroupAd.ad.responsiveSearchAd.descriptions[0]
                  ? datum.adGroupAd.ad.responsiveSearchAd.descriptions[0].text
                  : null;
                adData.description2 = datum.adGroupAd.ad.responsiveSearchAd.descriptions[1]
                  ? datum.adGroupAd.ad.responsiveSearchAd.descriptions[1].text
                  : null;
                adData.ad_name = adData.headline1;
                if (datum.adGroupAd.ad.responsiveSearchAd.path1) {
                  adData.displayUrl = `${adData.finalUrl}/${datum.adGroupAd.ad.responsiveSearchAd.path1}/${
                    datum.adGroupAd.ad.responsiveSearchAd.path2 || ''
                  }`;
                }
              }
              break;

            case 'LEGACY_RESPONSIVE_DISPLAY_AD':
              adData.ad_name = datum.adGroupAd.ad.imageAd ? datum.adGroupAd.ad.imageAd.name : null;
              break;

            case 'SHOPPING_SMART_AD': // empty obj
              break;

            case 'SHOPPING_PRODUCT_AD': // empty obj
              break;

            case 'UNKNOWN':
              adData.ad_name = datum.adGroupAd.ad.name;
              break;

            case 'VIDEO_TRUEVIEW_IN_STREAM_AD':
              if (datum.adGroupAd.ad.videoAd && datum.adGroupAd.ad.videoAd.inStream) {
                adData.headline1 = datum.adGroupAd.ad.videoAd.inStream.actionHeadline;
              }
              adData.ad_name = datum.adGroupAd.ad.name;
              break;

            case 'VIDEO_RESPONSIVE_AD':
              adData.ad_name = datum.adGroupAd.ad.name;
              adData.headline1 = datum.adGroupAd.ad.videoResponsiveAd.headlines
                ? datum.adGroupAd.ad.videoResponsiveAd.headlines[0].text
                : null;
              adData.description1 = datum.adGroupAd.ad.videoResponsiveAd.descriptions
                ? datum.adGroupAd.ad.videoResponsiveAd.descriptions[0].text
                : null;
              break;

            case 'CALL_AD':
              adData.ad_name = datum.adGroupAd.ad.name;
              adData.headline1 = datum.adGroupAd.ad.callAd.headline1;
              adData.headline2 = datum.adGroupAd.ad.callAd.headline2;
              adData.description1 = datum.adGroupAd.ad.callAd.description1;
              adData.description2 = datum.adGroupAd.ad.callAd.description2;
              break;

            case 'IN_FEED_VIDEO_AD':
              adData.ad_name = datum.adGroupAd.ad.name;

              if (datum.adGroupAd.ad.videoAd && datum.adGroupAd.ad.videoAd.inFeed) {
                adData.headline1 = datum.adGroupAd.ad.videoAd.inFeed.headline;
                adData.description1 = datum.adGroupAd.ad.videoAd.inFeed.description1;
                adData.description2 = datum.adGroupAd.ad.videoAd.inFeed.description2;
              }
              break;

            case 'VIDEO_NON_SKIPPABLE_IN_STREAM_AD':
              adData.ad_name = datum.adGroupAd.ad.name;
              break;

            default:
            // const util = require('util');
            // console.log(util.inspect(datum, {showHidden: false, depth: null}));
            // throw new Error('Need to investigate new type of ads: ' + adData.ad_type);
          }
          return adData;
        });
        return new DataResponse(report, req.extras);

      case 'keywords':
        req = await reportQuery(googleAdsSqlQueries[config.type] + ` BETWEEN '${start}' AND '${end}'`);
        res = req.data.results || [];

        report = res.map((datum: any) => {
          this.buildCost(datum);

          const date = (datum.segments && datum.segments.date) || start;
          const fixed: any = {
            campaign_id: datum.campaign.id,
            ad_group_id: datum.adGroup.id,
            keyword_id: datum.adGroupCriterion.resourceName.split('~')[1],
            date,
            month: toShortISO(date, 'month').replace('-', ''),
            keyword_matchType: datum.adGroupCriterion.keyword.matchType,
            keyword: datum.adGroupCriterion.keyword.text,
            approvalStatus: datum.adGroupCriterion.approvalStatus,
            servingStatus: datum.adGroupCriterion.systemServingStatus,
            adGroupCriterionStatus: datum.adGroupCriterion.status,
            firstPageCpc: datum.adGroupCriterion
              ? datum.adGroupCriterion.positionEstimates
                ? datum.adGroupCriterion.positionEstimates.firstPageCpcMicros / 1000000
                : null
              : null,
            firstPositionCpc: datum.adGroupCriterion
              ? datum.adGroupCriterion.positionEstimates
                ? datum.adGroupCriterion.positionEstimates.firstPositionCpcMicros / 1000000
                : null
              : null,
            labels: datum.adGroupCriterion.labels
              ? this.buildLabels(datum.adGroupCriterion.labels, labelsResources)
              : null,
          };
          return {...fixed, ...this.camelToSnakeCase(datum.metrics)};
        });

        // generate null rows for dates that not in the report
        if (!config.page) {
          // padding only on first page with start and end date
          report = report.concat([
            {date: start, month: toYearMonth(dateRange.start)},
            {date: end, month: toYearMonth(dateRange.end)},
          ]);
        }

        return new DataResponse(report, req.extras);
      case 'search':
        req = await reportQuery(googleAdsSqlQueries[config.type] + ` BETWEEN '${start}' AND '${end}'`);
        res = req.data.results || [];

        report = res.map((datum: any) => {
          this.buildCost(datum);

          const date = (datum.segments && datum.segments.date) || start;
          const fixed: any = {
            campaign_id: datum.campaign.id,
            ad_group_id: datum.adGroup.id,
            date,
            month: toShortISO(date, 'month').replace('-', ''),
            status: datum.searchTermView.status,
            search_term: datum.searchTermView.searchTerm,
            search_term_match_type: datum.segments.searchTermMatchType,
            keyword_matchType: datum.segments.keyword.info.matchType,
            keyword: datum.segments.keyword.info.text,
          };
          return {...fixed, ...this.camelToSnakeCase(datum.metrics)};
        });

        // generate null rows for dates that not in the report
        if (!config.page) {
          // padding only on first page with start and end date
          report = report.concat([
            {date: start, month: toYearMonth(dateRange.start)},
            {date: end, month: toYearMonth(dateRange.end)},
          ]);
        }

        return new DataResponse(report, req.extras);
      case 'geo': // live report
        if (!config.fields) {
          return new DataResponse([]);
        }

        const geoFields: string[] = subsetFields(googleAdsGeo['geo_fields'], this.rewriting(config.fields));
        const geoBreakdown: string[] = subsetFields(googleAdsGeo['geo_breakdown'], config.fields).map(
          gbd => 'segments.geo_target_' + gbd
        );
        if (config.fields.indexOf('country_id') !== -1) {
          geoBreakdown.push('geographic_view.country_criterion_id');
        }
        if (config.fields.indexOf('month') !== -1) {
          geoFields.push('segments.date');
        }
        const fields = geoBreakdown.concat(geoFields).join(', ');

        req = await reportQuery(
          `SELECT ${fields} FROM geographic_view WHERE segments.date BETWEEN '${start}' AND '${end}'`
        );
        res = req.data.results || [];

        report = res.map((datum: any) => {
          this.buildCost(datum);

          const date = (datum.segments && datum.segments.date) || start;

          const fixed: any = {
            campaign_id: datum.campaign ? datum.campaign.id : null,
            ad_group_id: datum.adGroup ? datum.adGroup.id : null,
            date,
            month: toShortISO(date, 'month').replace('-', ''),

            city_id: datum.segments
              ? datum.segments.geoTargetCity
                ? datum.segments.geoTargetCity.split('/')[1]
                : null
              : null,
            region_id: datum.segments
              ? datum.segments.geoTargetRegion
                ? datum.segments.geoTargetRegion.split('/')[1]
                : null
              : null,
            country_id: datum.geographicView
              ? datum.geographicView.countryCriterionId
                ? datum.geographicView.countryCriterionId
                : null
              : null,
            postal_code_id: datum.segments
              ? datum.segments.geoTargetPostalCode
                ? datum.segments.geoTargetPostalCode.split('/')[1]
                : null
              : null,
            type: datum.geographicView
              ? datum.geographicView.resourceName
                ? datum.geographicView.resourceName.split('~')[1]
                : null
              : null,
          };

          return {...fixed, ...this.camelToSnakeCase(datum.metrics)};
        });
        return new DataResponse(report, req.extras);

      case 'geotargets_country':
      case 'geotargets_region':
      case 'geotargets_city':
      case 'geotargets_postal_code':
        return new DataResponse([]);

      case 'age':
      case 'gender':
        if (!config.fields) {
          return new DataResponse([]);
        }

        const table = config.type === 'age' ? 'age_range' : config.type;
        const demographicsFields: string[] = subsetFields(
          googleAdsDemographicsFields['fields'],
          this.rewriting(config.fields),
          ['campaign.id', 'ad_group.id']
        ); // the API always fetch for ad group level
        req = await reportQuery(
          `SELECT ${demographicsFields} FROM ${table}_view WHERE segments.date BETWEEN '${start}' AND '${end}'`
        );
        res = req.data.results || [];

        report = res.map((datum: any) => {
          this.buildCost(datum);

          const criterionId = datum[googleAdsDemographicsView[config.type]].resourceName.split('~')[1];
          const criterionName = googleAdsDemographicsFormat[config.type][criterionId];
          const date = (datum.segments && datum.segments.date) || start; // month granularity handling #2485

          const fixed: any = {
            campaign_id: datum.campaign.id,
            ad_group_id: datum.adGroup.id,
            date,
            month: toShortISO(date, 'month').replace('-', ''),
            [config.type]: criterionName,
          };

          return {...fixed, ...this.camelToSnakeCase(datum.metrics)};
        });
        return new DataResponse(report, req.extras);

      case 'shopping':
        if (!config.fields) {
          return new DataResponse([]);
        }

        const shoppingFields: string[] = subsetFields(googleAdsShoppingFields['fields'], this.rewriting(config.fields));
        if (config.fields.includes('country_id')) {
          shoppingFields.push('segments.product_country');
        }
        req = await reportQuery(
          `SELECT ${shoppingFields} FROM shopping_performance_view WHERE segments.date BETWEEN '${start}' AND '${end}'`
        );
        res = req.data.results || [];

        report = res.map((datum: any) => {
          this.buildCost(datum);

          let date = start;
          let countryId;
          if (datum.segments) {
            if (datum.segments.date) {
              date = datum.segments.date;
              delete datum.segments.date;
            }
            if (datum.segments.productCountry) {
              countryId = datum.segments.productCountry.split('/')[1];
              delete datum.segments.productCountry;
            }
          }

          const fixed: any = {
            campaign_id: datum.campaign ? datum.campaign.id : null,
            ad_group_id: datum.adGroup ? datum.adGroup.id : null,
            date,
            month: toShortISO(date, 'month').replace('-', ''),
            country_id: countryId,
            product_country: countryId,
          };

          return {...fixed, ...this.camelToSnakeCase(datum.metrics), ...this.camelToSnakeCase(datum.segments)};
        });
        return new DataResponse(report, req.extras);

      case 'local_service_leads':
        req = await reportQuery(googleAdsSqlQueries[config.type] + ` BETWEEN '${start}' AND '${end}'`);
        res = req.data.results || [];

        report = res.map((datum: any) => {
          const lsl = datum.localServicesLead;
          const date = lsl.creationDateTime;
          const fixed: any = {
            lead_id: datum.localServicesLead.id,
            date,
            month: toShortISO(date, 'month').replace('-', ''),
            business_category: lsl.categoryId?.split('xcat:service_area_')[1],
            service_type: lsl.serviceId,
            phone_number: lsl.contactDetails.phoneNumber,
            consumer_name: lsl.contactDetails.consumerName,
            lead_type: lsl.leadType,
            lead_status: lsl.leadStatus,
            lead_charged_status: lsl.leadCharged ? 'Charged' : 'Not Charged',
          };
          return fixed;
        });
        return new DataResponse(report, req.extras);

      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: GoogleAccount) {
    const accounts = account.adsAccounts || [];

    const configs = accounts.map(a => ({account_id: a.id}));

    const tasks: Dictionary<Omit<GoogleAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private adAccountName(adAccount: GoogleAdsSubAccount) {
    return adAccount.name;
  }
}
