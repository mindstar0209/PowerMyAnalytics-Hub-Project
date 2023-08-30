import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Token} from 'simple-oauth2';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ShopifyAccount} from '../shopify/shopify.oauth';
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
} from './amazon.config';
import {Request} from 'express';
import {accountsService} from '../../services';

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
  page?: number;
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

export class AmazonAdsConnector extends DataConnector<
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
    templateId: 'ce06c8cd-d0db-4ebe-bb21-5943885aab3b', // owner: dev1@powermyanalytics.com
  };

  reportTypes: AmazonAdsType[] = AmazonAdsDimensionsCommonTypes.concat(
    AmazonAdsPerformanceCommonTypes,
    AmazonAdsSpAndSbTypes,
    AmazonAdsSpAndSdTypes,
    AmazonAdsSpTypes,
    AmazonAdsSbTypes
  );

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

  async asyncReportStatus(account: ShopifyAccount, dateRange: DateRange, config: any, reportInfo: any) {
    let req;
    try {
      req = await this.provider.request(
        `${amazonAdsRegions[account.token.region].apiUrl}v2/reports/${reportInfo}`,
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

    if (reportStatus.status === 'SUCCESS') {
      return reportStatus;
    }
    if (reportStatus.status === 'IN_PROGRESS') {
      return false;
    }
    if (reportStatus.status === 'FAILURE') {
      throw new Error('report status - FAILURE');
    }

    throw new ServerError(`Explore report status - ${reportStatus.report_status}`);
  }

  async asyncReportData(
    account: AmazonAdsAccount,
    dateRange: DateRange,
    config: AmazonAdsReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    const res = await fetch(reportStatus.location, {
      headers: {
        'Amazon-Advertising-API-ClientId': account.token.clientId,
        'Amazon-Advertising-API-Scope': config.profile_id,
        Authorization: 'Bearer ' + account.token.access_token,
      },
      redirect: 'manual',
    });
    const location = res.headers.get('location');
    const content = await new RemoteUnZipper(location as string, 'gz').load();
    console.info('done downloading');

    const report: any[] = JSON.parse(content as string);

    // report is only for one day
    const end = toShortISO(dateRange.end);
    report.forEach(datum => {
      datum.date = end;
    });

    return new DataResponse(report);
  }

  buildCampaignsData(data: any[], type: 'seller' | 'vendor'): any[] {
    return data.map(datum => {
      datum.campaignName = datum.name;
      delete datum.name;

      datum.campaignTargetingType = datum.targetingType; // #3527
      delete datum.targetingType;

      delete datum.bidding;
      delete datum.creative;

      // build date fields from YYYYMMDD
      ['startDate', 'endDate'].forEach(d => {
        if (datum[d]) {
          datum[d] = datum[d].slice(0, 4) + '-' + datum[d].slice(4, 6) + '-' + datum[d].slice(6, 8);
        }
      });
      datum.status = datum.endDate ? (datum.endDate < toShortISO(new Date()) ? 'Ended' : 'Running') : 'Running';

      datum.profileType = type; // required for calculating Orders and Sales formulas https://advertising.amazon.com/help/ref=ams_head_help?entityId=ENTITY1JL1IRSSRZXDY#GG44RFW942U9F6F5

      return datum;
    });
  }

  buildAdGroupsData(data: any[]): any[] {
    return data.map(datum => {
      datum.adGroupName = datum.name;
      delete datum.name;

      return datum;
    });
  }

  async reportData(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig) {
    const profile = (account.profiles || []).find(a => a.id === config.profile_id);
    if (!profile) {
      throw new BadRequestError('Account not found');
    }

    let req: DataResponse, res: any, report: any[];

    let version, type;
    switch (config.type) {
      case 'campaigns':
      case 'adGroups':
        version = config.campaignType === 'sp' ? 'v2/' : '';
        req = await this.provider.request(
          `${amazonAdsRegions[account.token.region].apiUrl}${version}${config.campaignType}/${config.type}`,
          'GET',
          {
            'Amazon-Advertising-API-ClientId': account.token.clientId,
            'Amazon-Advertising-API-Scope': config.profile_id,
            Authorization: 'Bearer ' + account.token.access_token,
          },
          null,
          {
            count: 5000, // max 5000
            startIndex: config.page || 0,
          }
        );
        res = req.data;

        switch (config.type) {
          case 'campaigns':
            report = this.buildCampaignsData(res, profile.type);
            break;
          case 'adGroups':
            report = this.buildAdGroupsData(res);
            break;
        }

        return new DataResponse(report, req.extras);
      // https://advertising.amazon.com/API/docs/en-us/concepts/reporting/report-types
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

        // Reports are only available for 60 days.
        const earliest = new Date(new Date().getTime() - 60 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        if (dateRange.start > dateRange.end) {
          return new DataResponse([]);
        }

        const body: Dictionary = {};
        const additionalMetrics = amazonAdsReportAdditionalMetrics[config.type] || [];
        let metrics: string[] = (amazonAdsMetrics[config.campaignType] as string[]).concat(additionalMetrics);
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
          case 'performance_targets':
            body['segment'] = 'query';
            break;
          case 'performance_productAds':
            if (profile.type === 'seller') {
              metrics.push('sku'); // sku field supported only for sellers (not for vendors)
            }
            break;
          case 'performance_asins':
            if (config.campaignType === 'sp') {
              body['campaignType'] = 'sponsoredProducts';
            }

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
        req = await this.provider.request(
          `${amazonAdsRegions[account.token.region].apiUrl}${version}${type}/${recordType}/report`,
          'POST',
          {
            'Amazon-Advertising-API-ClientId': account.token.clientId,
            'Amazon-Advertising-API-Scope': config.profile_id,
            Authorization: 'Bearer ' + account.token.access_token,
            'Content-Type': 'application/json',
          },
          {
            reportDate: toShortISO(dateRange.end).split('-').join(''), // only one day YYYYMMDD
            metrics: metrics.join(','),
            ...body,
          }
        );

        res = req.data;
        return new AsyncDataResponse(res.reportId);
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
