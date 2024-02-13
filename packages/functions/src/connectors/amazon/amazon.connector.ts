import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Token} from 'simple-oauth2';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AmazonAdsAccount, AmazonAdsOAuthProvider} from './amazon.oauth';
import {amazonMWSMarketplaces} from '../amazonmws/amazonmws.config';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {BadRequestError, ServerError, TryAgainSoonError} from '../../utils/errors/errors';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import fetch from 'node-fetch';
import {
  amazonAdsAsinsReportMetrics,
  amazonAdsMetrics,
  amazonAdsRegions,
  amazonAdsReportAdditionalMetrics,
  amazonAdsSBVideoMetrics,
  amazonFieldsLegacyToAPI,
  campaignBiddingStrategy,
  spCampaignReportIdFields,
} from './amazon.config';
import {Request} from 'express';
import {accountsService} from '../../services';
import {FieldsMapper} from '../../utils/fields-mapper/fields-mapper';

// performance reports name should be "performance_<recordType>"
export type AmazonAdsType =
  | 'performance_campaigns'
  | 'performance_adGroups'
  | 'performance_keywords'
  | 'performance_placement'
  | 'performance_productAds'
  | 'performance_ads'
  | 'performance_asins'
  | 'performance_targets'
  | 'campaigns'
  | 'adGroups';
export type AmazonAdsCampaignType = 'sp' | 'sb' | 'sd'; // Sponsored Products, Sponsored Brands, Sponsored Displays

const AmazonAdsDimensionsCommonTypes: AmazonAdsType[] = ['campaigns', 'adGroups'];
const AmazonAdsPerformanceCommonTypes: AmazonAdsType[] = ['performance_campaigns', 'performance_adGroups'];
const AmazonAdsSpAndSbTypes: AmazonAdsType[] = ['performance_keywords', 'performance_placement'];
const AmazonAdsSpAndSdTypes: AmazonAdsType[] = ['performance_productAds', 'performance_asins'];
const AmazonAdsSpTypes: AmazonAdsType[] = ['performance_targets'];
const AmazonAdsSbTypes: AmazonAdsType[] = ['performance_ads'];

export interface AmazonAdsReportDataConfig extends ReportDataConfig {
  type: AmazonAdsType;
  profile_id: string;
  campaignType: AmazonAdsCampaignType;
  tactic?: string;
  page?: number | string;
}

export interface AmazonAdsSubAccount {
  id: string;
  name: string;
  type: 'seller' | 'vendor';
  marketplaceId: string;
  currency?: string;
  timezone?: string;
}

const campaignsDimensionsJoin = {
  canUseQuery: true,
  isUnique: true,
  keys: ['campaignId'],
};

const adgroupsDimensionsJoin = {
  canUseQuery: true,
  isUnique: true,
  keys: ['adGroupId'],
  extra: {
    campaigns: campaignsDimensionsJoin,
  },
};

const dateRangeSensitiveByCampaignType = {
  sp: 30,
  sb: 1,
  sd: 1,
};

export class AmazonAdsConnector extends MigratedDataConnector<
  AmazonAdsAccount,
  AmazonAdsOAuthProvider,
  AmazonAdsReportDataConfig
> {
  wwwConnectorId = 'amazon-ads';

  configMainKey = 'profile_id';

  dateRangeInvariant = new Set<AmazonAdsType>(['campaigns', 'adGroups']);

  // date range must be one day for non sp campaigns
  dateRangeSensitiveSecondaryKey = 'campaignType';
  dateRangeSensitive = {
    performance_campaigns: dateRangeSensitiveByCampaignType,
    performance_adGroups: dateRangeSensitiveByCampaignType,
    performance_productAds: dateRangeSensitiveByCampaignType,
    performance_ads: dateRangeSensitiveByCampaignType,
    performance_keywords: dateRangeSensitiveByCampaignType,
    performance_placement: dateRangeSensitiveByCampaignType,
    performance_asins: dateRangeSensitiveByCampaignType,
    performance_targets: dateRangeSensitiveByCampaignType,
  };

  tablesPriority: AmazonAdsType[] = [
    'performance_campaigns',
    'performance_adGroups',
    'performance_productAds',
    'performance_ads',
    'performance_keywords',
  ];

  tablesJoin = {
    performance_campaigns: {
      campaigns: campaignsDimensionsJoin,
    },
    performance_adGroups: {
      adGroups: adgroupsDimensionsJoin,
      campaigns: campaignsDimensionsJoin,
    },
    performance_productAds: {
      adGroups: adgroupsDimensionsJoin,
      campaigns: campaignsDimensionsJoin,
    },
    performance_ads: {
      adGroups: adgroupsDimensionsJoin,
      campaigns: campaignsDimensionsJoin,
    },
    performance_keywords: {
      adGroups: adgroupsDimensionsJoin,
      campaigns: campaignsDimensionsJoin,
    },
    performance_placement: {
      campaigns: campaignsDimensionsJoin,
    },
    performance_targets: {
      adGroups: adgroupsDimensionsJoin,
      campaigns: campaignsDimensionsJoin,
    },
    performance_asins: {
      adGroups: adgroupsDimensionsJoin,
      campaigns: campaignsDimensionsJoin,
    },
    adGroups: {
      campaigns: campaignsDimensionsJoin,
    },
  };

  googleAnalyticsConfig = {
    // only campaign level include all the campaign types https://advertising.amazon.com/API/docs/en-us/concepts/reporting/report-types#availability-by-ad-type
    date: [this.dateColumn],
    campaign: ['campaignName'],
    adCost: ['cost'],
    adClicks: ['clicks'],
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    sourceNames: ['AMAZON_ADS'],
    appsScriptId: '1oB9eaXnPwmOu8ekAyyZpxv5Tqwc5F7KqhQbVVDzp-B6Svtal5HeU2AWn',
    deploymentId: 'AKfycbx2nYZLvTT2Qg1Kg6h-HMPRbk2ss5n8-rouvMDFxNN7_GLnVbhN8gI',
    templateId: '62586551-e906-409a-aa81-e2e7f96a9f7c',
  };

  reportTypes: AmazonAdsType[] = AmazonAdsDimensionsCommonTypes.concat(
    AmazonAdsPerformanceCommonTypes,
    AmazonAdsSpAndSbTypes,
    AmazonAdsSpAndSdTypes,
    AmazonAdsSpTypes,
    AmazonAdsSbTypes
  );

  fieldsMapper = new FieldsMapper(amazonFieldsLegacyToAPI);

  constructor() {
    super('amazon', new AmazonAdsOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: AmazonAdsSubAccount[] = (req as any).accountSnapshot.get('profiles') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these amazon ads profiles. Please reconnect. | ');
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    return schema;
  }

  // https://advertising.amazon.com/API/docs/en-us/reference/1-0/managerAccount#/Manager%20Accounts/createManagerAccount
  async getManagedProfiles(token: Token): Promise<Dictionary<AmazonAdsSubAccount>> {
    const managedProfiles: Dictionary<AmazonAdsSubAccount> = {};

    const adAccountsReq = await this.provider.request(
      `${amazonAdsRegions[token.region].apiUrl}managerAccounts`,
      'GET',
      {
        'Amazon-Advertising-API-ClientId': token.clientId,
        Authorization: 'Bearer ' + token.access_token,
      }
    );

    const managerAdAccounts = adAccountsReq.data.managerAccounts;

    managerAdAccounts.forEach((m: any) => {
      m.linkedAccounts.forEach((account: any) => {
        // Amazon Ads reporting support only seller and vendor accounts (for example, type agency is not allowed)
        const accountType = account.accountType.toLowerCase();
        if (accountType === 'seller' || accountType === 'vendor') {
          const profileId = account.profileId;

          managedProfiles[profileId] = {
            id: account.profileId,
            name: account.accountName,
            type: accountType,
            marketplaceId: account.marketplaceId,
          };
        }
      });
    });

    return managedProfiles;
  }

  // https://advertising.amazon.com/API/docs/en-us/reference/2/profiles
  async getProfiles(token: Token): Promise<Dictionary<AmazonAdsSubAccount>> {
    const profiles: Dictionary<AmazonAdsSubAccount> = {};

    const adAccountsReq = await this.provider.request(`${amazonAdsRegions[token.region].apiUrl}v2/profiles`, 'GET', {
      'Amazon-Advertising-API-ClientId': token.clientId,
      Authorization: 'Bearer ' + token.access_token,
    });

    const adAccounts = adAccountsReq.data;

    adAccounts.forEach((account: any) => {
      // Amazon Ads reporting support only seller and vendor accounts (for example, type agency is not allowed)
      if (account.accountInfo.type === 'seller' || account.accountInfo.type === 'vendor') {
        const profileId = String(account.profileId);

        profiles[profileId] = {
          id: profileId,
          name: account.accountInfo.name,
          type: account.accountInfo.type,
          currency: account.currencyCode,
          marketplaceId: account.accountInfo.marketplaceStringId,
          timezone: account.timezone,
        };
      }
    });

    return profiles;
  }

  async profiles(token: Token): Promise<AmazonAdsSubAccount[]> {
    const managedProfiles = await this.getManagedProfiles(token);
    const profiles = await this.getProfiles(token);

    return Object.values({...managedProfiles, ...profiles}); // order matter, managedProfiles doesn't have info about the account currency and timezone
  }

  getConfigName(account: AmazonAdsAccount, config: any) {
    const accounts = account.profiles || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: AmazonAdsAccount): Promise<ConfigItem[]> {
    const adAccounts = await this.profiles(account.token);

    await accountsService.update(this.provider.id(account), {profiles: adAccounts});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Accounts', // naming as in the UI
        helpText: 'Select the account you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
    ];
  }

  async asyncReportStatus(
    account: AmazonAdsAccount,
    dateRange: DateRange,
    config: any,
    reportInfo: {reportId: string; type: string}
  ) {
    let req;
    const version: string = config.campaignType === 'sp' ? 'reporting' : 'v2';

    try {
      req = await this.provider.request(
        `${amazonAdsRegions[account.token.region].apiUrl}${version}/reports/${reportInfo.reportId}`,
        'GET',
        {
          'Amazon-Advertising-API-ClientId': account.token.clientId,
          'Amazon-Advertising-API-Scope': config.profile_id,
          Authorization: 'Bearer ' + account.token.access_token,
        }
      );
    } catch (e) {
      if (e instanceof TryAgainSoonError) {
        return false;
      }

      throw e;
    }

    const reportStatus = req.data;

    console.log('reportStatus', reportStatus);

    const status = reportStatus.status;
    // https://advertising.amazon.com/API/docs/en-us/offline-report-prod-3p#/Asynchronous%20Reports/getAsyncReport
    if (status === 'SUCCESS' || status === 'COMPLETED') {
      return {reportStatus, type: reportInfo.type};
    }
    if (status === 'IN_PROGRESS' || status === 'PROCESSING' || status === 'PENDING') {
      return false;
    }
    if (status === 'FAILURE' || status === 'FAILED') {
      throw new Error('report status - FAILURE');
    }

    throw new ServerError(`Explore report status - ${reportStatus.report_status}`);
  }

  fixIds(txt: string) {
    // campaignId and adGroupId are numbers (javascript cant handle big integers, convert to string)
    return txt
      .replace(/"campaignId": ?(\d+)/g, '"campaignId":$1,"newCampaignId":"$1"')
      .replace(/"adGroupId": ?(\d+)/g, '"adGroupId":$1,"newAdGroupId":"$1"');
  }

  async asyncReportData(
    account: AmazonAdsAccount,
    dateRange: DateRange,
    config: AmazonAdsReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    const status = reportStatus.reportStatus;
    console.log('reportStatus', status);
    let downloadUrl = status.url; // v3
    if (status.location) {
      // v2
      const res = await fetch(status.location, {
        headers: {
          'Amazon-Advertising-API-ClientId': account.token.clientId,
          'Amazon-Advertising-API-Scope': config.profile_id,
          Authorization: 'Bearer ' + account.token.access_token,
        },
        redirect: 'manual',
      });

      downloadUrl = res.headers.get('location');
    }

    const content = await new RemoteUnZipper(downloadUrl as string, 'gz').load();
    console.info('done downloading');
    const fixReport = this.fixIds(content as string);

    const report = this.fieldsMapper.buildData(JSON.parse(fixReport as string));

    if (status.location) {
      // v2
      // report is only for one day
      const end = toShortISO(dateRange.end);
      report.forEach(datum => {
        datum.date = end;
      });
    }

    switch (reportStatus.type) {
      case 'performance_campaigns':
      case 'performance_adGroups':
      case 'performance_placement':
        if (config.campaignType === 'sp') {
          report.forEach((datum: any) => {
            datum.campaignStrategy = campaignBiddingStrategy[datum.biddingStrategy];
            delete datum.biddingStrategy;
          });
        }
        break;
      case 'performance_keywords':
        report.forEach((datum: any) => {
          datum.keywordId = datum.targetId;
          datum.keywordText = config.campaignType === 'sp' ? datum.targetingExpression : datum.keywordText;
          delete datum.targetId;
          delete datum.targetingExpression;
        });
        break;
    }

    return new DataResponse(report);
  }

  buildCampaignsData(res: any, campaignType: string, type: 'seller' | 'vendor'): any[] {
    return res.map((datum: any) => {
      datum.campaignName = datum.name;
      delete datum.name;

      delete datum.bidding;
      delete datum.creative;
      delete datum.dynamicBidding;
      delete datum.smartDefault;

      if (campaignType === 'sp') {
        datum.campaignTargetingType = datum.targetingType; // #3527
        datum.dailyBudget = datum.budget.budget;
        delete datum.budget;
        delete datum.targetingType;
      }

      if (campaignType === 'sb') {
        datum.isMultiAdGroupsEnabled = datum.isMultiAdGroupsEnabled ? 1 : 0;
        datum.newCampaignId = datum.campaignId;
        datum.campaignId = parseInt(datum.campaignId);
      }

      if (campaignType === 'sd') {
        // build date fields from YYYYMMDD
        ['startDate', 'endDate'].forEach(d => {
          if (datum[d]) {
            datum[d] = datum[d].slice(0, 4) + '-' + datum[d].slice(4, 6) + '-' + datum[d].slice(6, 8);
          }
        });
      }

      datum.status = datum.endDate ? (datum.endDate < toShortISO(new Date()) ? 'Ended' : 'Running') : 'Running';

      datum.profileType = type; // required for calculating Orders and Sales formulas https://advertising.amazon.com/help/ref=ams_head_help?entityId=ENTITY1JL1IRSSRZXDY#GG44RFW942U9F6F5

      return datum;
    });
  }

  buildAdGroupsData(res: any, campaignType: string): any[] {
    if (campaignType === 'sb') {
      return res.map((datum: any) => {
        datum.adGroupName = datum.name;
        datum.newAdGroupId = datum.adGroupId;
        datum.adGroupId = parseInt(datum.adGroupId);
        datum.newCampaignId = datum.campaignId;
        datum.campaignId = parseInt(datum.campaignId);
        delete datum.name;

        return datum;
      });
    }

    return res.map((datum: any) => {
      datum.adGroupName = datum.name;
      delete datum.name;

      return datum;
    });
  }

  buildHeaders(config: any, account: AmazonAdsAccount): Promise<any> {
    const headers: any = {
      'Amazon-Advertising-API-ClientId': account.token.clientId,
      'Amazon-Advertising-API-Scope': config.profile_id,
      Authorization: 'Bearer ' + account.token.access_token,
    };
    if (config.campaignType === 'sd') {
      return headers;
    }
    const singularType = config.type.slice(0, -1);
    const contentType =
      config.campaignType === 'sp'
        ? `application/vnd.sp${singularType}.v3+json`
        : `application/vnd.sb${singularType}resource.v4+json`;

    headers['Accept'] = contentType;
    headers['Content-Type'] = contentType;

    return headers;
  }

  async reportData(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig) {
    const profile = (account.profiles || []).find(a => a.id === config.profile_id);
    if (!profile) {
      throw new BadRequestError('Account not found');
    }

    let req: DataResponse, res: any, report: any[];

    let version,
      body: Dictionary | null = {},
      type,
      path,
      metrics: string[] = [];
    switch (config.type) {
      case 'campaigns':
      case 'adGroups':
        let method,
          otherParams = {};
        const headers = this.buildHeaders(config, account);
        if (config.campaignType === 'sp' || config.campaignType === 'sb') {
          // https://advertising.amazon.com/API/docs/en-us/sponsored-products/3-0/openapi/prod#tag/Campaigns/operation/ListSponsoredProductsCampaigns
          if (config.page) {
            body.nextToken = config.page;
          }
          body.stateFilter = {
            include: ['ARCHIVED', 'PAUSED', 'ENABLED'],
          };

          const version = config.campaignType !== 'sp' ? '/v4' : '';
          path = `${amazonAdsRegions[account.token.region].apiUrl}${config.campaignType}${version}/${config.type}/list`;
          method = 'POST';
        } else {
          body = null;
          path = `${amazonAdsRegions[account.token.region].apiUrl}${config.campaignType}/${config.type}`;
          method = 'GET';
          otherParams = {
            count: 5000, // max 5000
            startIndex: config.page || 0,
          };
        }

        req = await this.provider.request(path, method, headers, body, otherParams);
        res = req.data;

        switch (config.type) {
          case 'campaigns':
            if (config.campaignType === 'sp' || config.campaignType === 'sb') {
              res = res.campaigns;
            }
            report = this.buildCampaignsData(res, config.campaignType, profile.type);
            break;
          case 'adGroups':
            if (config.campaignType === 'sp' || config.campaignType === 'sb') {
              res = res.adGroups;
            }
            report = this.buildAdGroupsData(res, config.campaignType);
            break;
        }

        return new DataResponse(report, req.extras);

      case 'performance_campaigns':
      case 'performance_adGroups':
      case 'performance_productAds':
      case 'performance_ads':
      case 'performance_keywords':
      case 'performance_placement':
      case 'performance_targets':
      case 'performance_asins':
        // no live reports because it's take too much time
        if (config.fields) {
          return new DataResponse([]);
        }

        let daysLimit = 60; // v2

        if (config.campaignType === 'sp') {
          // v3
          daysLimit = 95;
        }
        const earliest = new Date(new Date().getTime() - daysLimit * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        if (dateRange.start > dateRange.end) {
          return new DataResponse([]);
        }

        let additionalMetrics: any[] = [];

        // v3 https://advertising.amazon.com/API/docs/en-us/reporting/v3/report-types
        if (config.campaignType === 'sp') {
          let groupBy: any[] = [];
          let reportTypeId = '';
          let filters: any[] = [];
          metrics = amazonAdsMetrics['sp'] as string[];
          additionalMetrics = amazonAdsReportAdditionalMetrics[config.type] ?? [];
          path = `${amazonAdsRegions[account.token.region].apiUrl}reporting/reports`;

          switch (config.type) {
            case 'performance_campaigns':
              groupBy = ['campaign'];
              reportTypeId = 'spCampaigns';
              metrics = metrics.concat(spCampaignReportIdFields);

              break;
            case 'performance_adGroups':
              groupBy = ['adGroup', 'campaign'];
              reportTypeId = 'spCampaigns';
              metrics = metrics.concat(additionalMetrics, spCampaignReportIdFields);
              break;
            case 'performance_productAds':
              groupBy = ['advertiser'];
              reportTypeId = 'spAdvertisedProduct';
              metrics = metrics.concat(additionalMetrics);
              if (profile.type === 'seller') {
                metrics.push('advertisedSku'); // sku field supported only for sellers (not for vendors)
              }
              break;
            case 'performance_keywords':
              groupBy = ['searchTerm'];
              reportTypeId = 'spSearchTerm';
              metrics = metrics.concat(additionalMetrics);
              filters = [
                {
                  field: 'keywordType',
                  values: ['BROAD', 'PHRASE', 'EXACT'],
                },
              ];
              break;
            case 'performance_placement':
              groupBy = ['campaign', 'campaignPlacement'];
              reportTypeId = 'spCampaigns';
              metrics = metrics.concat(spCampaignReportIdFields);
              break;
            case 'performance_targets':
              groupBy = ['searchTerm'];
              reportTypeId = 'spSearchTerm';
              metrics = metrics.concat(additionalMetrics);
              filters = [
                {
                  field: 'keywordType',
                  values: ['TARGETING_EXPRESSION', 'TARGETING_EXPRESSION_PREDEFINED'],
                },
              ];
              break;
            case 'performance_asins':
              metrics = Array.from(amazonAdsAsinsReportMetrics['sp'] as string[]); // #4042
              groupBy = ['asin'];
              reportTypeId = 'spPurchasedProduct';
              filters = [
                {
                  field: 'keywordType',
                  values: ['BROAD', 'PHRASE', 'EXACT'],
                },
              ];
              if (profile.type === 'seller') {
                metrics.push('advertisedSku'); // sku field supported only for sellers (not for vendors)
              }
              break;
          }

          const columns = this.fieldsMapper.translate(metrics as string[]);
          const configuration: any = {
            adProduct: 'SPONSORED_PRODUCTS',
            columns,
            reportTypeId,
            format: 'GZIP_JSON',
            groupBy,
            timeUnit: 'DAILY',
          };

          if (filters.length) {
            configuration.filters = filters;
          }

          body = {
            configuration,
            startDate: toShortISO(dateRange.start),
            endDate: toShortISO(dateRange.end),
          };
        }
        // v2 https://advertising.amazon.com/API/docs/en-us/reporting/v2/report-types
        else {
          additionalMetrics = amazonAdsReportAdditionalMetrics[config.type] || [];
          metrics = (amazonAdsMetrics[config.campaignType] as string[]).concat(additionalMetrics);
          let recordType = config.type.split('_')[1];
          switch (config.type) {
            case 'performance_keywords':
              body['segment'] = 'query';
              if (config.campaignType === 'sb') {
                metrics = [
                  'campaignId',
                  'clicks',
                  'cost',
                  'impressions',
                  'attributedConversions14d',
                  'attributedSales14d',
                ].concat(amazonAdsSBVideoMetrics, additionalMetrics);
              }
              break;
            case 'performance_placement':
              body['segment'] = 'placement';
              recordType = 'campaigns';
              break;
            case 'performance_productAds':
              if (profile.type === 'seller') {
                metrics.push('sku'); // sku field supported only for sellers (not for vendors)
              }
              break;
            case 'performance_asins':
              metrics = amazonAdsAsinsReportMetrics[config.campaignType] as string[];
              if (profile.type === 'seller') {
                metrics.push('sku'); // sku field supported only for sellers (not for vendors)
              }
              break;
          }

          if (config.campaignType === 'sb') {
            // include video campaigns (SBV)
            body['creativeType'] = 'all';
          }

          if (config.tactic) {
            // for Sponsored Display reports
            body['tactic'] = config.tactic;
          }

          version = config.campaignType === 'sd' ? '' : 'v2/';
          type = config.campaignType === 'sb' ? 'hsa' : config.campaignType;
          path = `${amazonAdsRegions[account.token.region].apiUrl}${version}${type}/${recordType}/report`;
          body = {
            reportDate: toShortISO(dateRange.end).split('-').join(''), // only one day YYYYMMDD
            metrics: metrics.join(','),
            ...body,
          };
        }

        req = await this.provider.request(
          path,
          'POST',
          {
            'Amazon-Advertising-API-ClientId': account.token.clientId,
            'Amazon-Advertising-API-Scope': config.profile_id,
            Authorization: 'Bearer ' + account.token.access_token,
            'Content-Type': 'application/json',
          },
          body
        );

        res = req.data;
        return new AsyncDataResponse({reportId: res.reportId, type: config.type});
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: AmazonAdsAccount) {
    const adAccounts: AmazonAdsSubAccount[] = account.profiles || [];

    const spConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sp'}));
    const sbConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sb'}));
    const sdConfigs: any = adAccounts
      .filter(
        a => amazonMWSMarketplaces[a.marketplaceId] && amazonMWSMarketplaces[a.marketplaceId].supportSponsoredDisplayAds
      )
      .map(a => ({profile_id: a.id, campaignType: 'sd'}));
    const sdPerformanceConfigs: any = adAccounts
      .filter(
        a => amazonMWSMarketplaces[a.marketplaceId] && amazonMWSMarketplaces[a.marketplaceId].supportSponsoredDisplayAds
      )
      .map(a => [
        {profile_id: a.id, campaignType: 'sd', tactic: 'T00020'},
        {profile_id: a.id, campaignType: 'sd', tactic: 'T00030'},
      ])
      .reduce((a, b) => a.concat(b), []);

    const tasks: Dictionary<Omit<AmazonAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    AmazonAdsDimensionsCommonTypes.forEach(t => (tasks[t] = spConfigs.concat(sbConfigs, sdConfigs)));
    AmazonAdsPerformanceCommonTypes.forEach(t => (tasks[t] = spConfigs.concat(sbConfigs, sdPerformanceConfigs)));
    AmazonAdsSpAndSbTypes.forEach(t => (tasks[t] = spConfigs.concat(sbConfigs)));
    AmazonAdsSpAndSdTypes.forEach(t => (tasks[t] = spConfigs.concat(sdPerformanceConfigs)));
    AmazonAdsSpTypes.forEach(t => (tasks[t] = spConfigs));
    AmazonAdsSbTypes.forEach(t => (tasks[t] = sbConfigs));

    return tasks;
  }

  private adAccountName(adAccount: AmazonAdsSubAccount) {
    return `${adAccount.name} - ${
      amazonMWSMarketplaces[adAccount.marketplaceId] ? amazonMWSMarketplaces[adAccount.marketplaceId].name : 'Unknown'
    } (${adAccount.id})`;
  }
}
