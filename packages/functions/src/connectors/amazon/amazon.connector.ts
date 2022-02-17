import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {ConfigItem} from '../../../../shared/types/connector';
import {Token} from 'simple-oauth2';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ShopifyAccount} from '../shopify/shopify.oauth';
import {accountsService} from '../../services';
import {AmazonAdsAccount, AmazonAdsOAuthProvider} from "./amazon.oauth";
import {amazonMWSMarketplaces} from "../amazonmws/amazonmws.config";

export type AmazonAdsType = 'analytics' | 'campaigns' | 'ad_groups' | 'ads';

export interface AmazonAdsReportDataConfig extends ReportDataConfig {
  type: AmazonAdsType;
  profile_id: string;
  page?: any;
}

export interface AmazonAdsSubAccount {
  id: string;
  name: string;
  marketplaceId: string;
  currency: string;
  timezone: string;
}

export class AmazonAdsConnector extends DataConnector<AmazonAdsAccount, AmazonAdsOAuthProvider, AmazonAdsReportDataConfig> {
  configMainKey = 'profile_id';

  dateRangeInvariant = new Set<AmazonAdsType>(['campaigns', 'ad_groups', 'ads']);
  dateRangeSensitive = { // TODO
    analytics: 185 // date range must be less than 186 days
  };

  tablesJoin = { // TODO
    analytics: {
      ads: {
        keys: ['PIN_PROMOTION_ID'],
        extra: {
          ad_groups: {
            keys: ['AD_GROUP_ID'],
            extra: {
              campaigns: {
                keys: ['CAMPAIGN_ID']
              }
            }
          }
        }
      },
      ad_groups: {
        keys: ['AD_GROUP_ID'],
        extra: {
          campaigns: {
            keys: ['CAMPAIGN_ID']
          }
        }
      },
      campaigns: {
        keys: ['CAMPAIGN_ID']
      }
    },
    ads: {
      ad_groups: {
        keys: ['AD_GROUP_ID'],
        extra: {
          campaigns: {
            keys: ['CAMPAIGN_ID']
          }
        }
      },
      campaigns: {
        keys: ['CAMPAIGN_ID']
      }
    },
    ad_groups: {
      campaigns: {
        keys: ['CAMPAIGN_ID']
      }
    }
  };

  googleAnalyticsConfig = { // TODO
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content', 'ad_group_name'],
    keyword: ['utm_term'],
    adDestinationUrl: ['ad_destination_url'],
    adCost: ['SPEND_IN_MICRO_DOLLAR'],
    adClicks: ['CLICKTHROUGHS'],
    impressions: ['IMPRESSIONS']
  };

  dataStudioConfig = {
    appsScriptId: '1aKJ39L9SobAI-TTURbnfX7mj5_eSBUC3HJMRCaeJTUMw65rQ-rfoSdsi', // TODO
    deploymentId: 'AKfycbyXwkZCuW8YOjNrOJaPs1kQ6Xx8j3Baur08VbumE7pcHxt92AkaZZGvAu56z04K2uSi', // TODO
    templateId: 'ca1907b3-79af-4a81-8e19-ce1ef43a82b6' // TODO
  };

  reportTypes: AmazonAdsType[] = ['analytics', 'campaigns', 'ad_groups', 'ads'];

  constructor() {
    super('amazon', new AmazonAdsOAuthProvider());
    this.init();
  }

  async profiles(token: Token): Promise<AmazonAdsSubAccount[]> {
    const adAccountsReq = await this.provider.request(`${this.provider.config.apiUrl.ads}profiles`, 'GET',{
      'Amazon-Advertising-API-ClientId': token.clientId,
      'Authorization': 'Bearer ' + token.access_token
    });

    const adAccounts = adAccountsReq.data;

    return adAccounts.map((account: any) => {
      return {
        id: account.profileId,
        name: account.accountInfo.name,
        currency: account.currencyCode,
        marketplaceId: account.accountInfo.marketplaceStringId,
        timezone: account.timezone,
      };
    });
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
          value: a.id
        }))
      }
    ];
  }

  async asyncReportStatus(account: ShopifyAccount, dateRange: DateRange, config: any, reportInfo: any) {
    // const req = await this.provider.request(`ads/v4/advertisers/${config.advertiser_id}/delivery_metrics/async`, account.token, {
    //   token: reportInfo
    // });
    // const reportStatus = req.data;
    //
    // console.log('reportStatus', reportStatus);
    //
    // if (reportStatus.report_status === 'FINISHED') {
    //   return reportStatus;
    // }
    // if (reportStatus.report_status === 'IN_PROGRESS') {
    //   return false;
    // }
    // if (reportStatus.report_status === 'FAILED') {
    //   throw new Error('report status - FAILED');
    // }
    //
    // throw new ServerError(`Explore report status - ${reportStatus.report_status}`);
  }

  async asyncReportData(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig, reportInfo: any, reportStatus: any) {
    // const res = await fetch(reportStatus.url);
    // const text = await res.text();
    // const content = JSON.parse(text.replace(/_ID": ?(\d+)/g, '_ID":"$1"'));
    // console.info('done downloading');
    //
    // let report = [{DATE: toShortISO(dateRange.start)}, {DATE: toShortISO(dateRange.end)}]; // padding, because of live requests limit of 186 days
    //
    // if (Object.keys(content).length === 0) {  // done no data
    //   return new DataResponse(report);
    // }
    //
    // const currencyFields = subsetFields(AmazonAdsAnalyticsCurrencyFields, config.fields);
    // report = report.concat(this.buildData(Object.values(content).reduce((a: any[], b) => a.concat(b), []), currencyFields));
    //
    // return new DataResponse(report, []);
    return new DataResponse([]);
  }

  buildData(data: any[], currencyFields: string[]): any[] {
    return data.map(datum => {
      // fix micro currency
      currencyFields.forEach(f => {
        if (datum[f]) {
          datum[f] = datum[f] / 1000000;
        }
      });

      return datum;
    });
  }

  async reportData(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig) {
    switch (config.type) {
      case 'campaigns':
      case 'ad_groups':
      case 'ads':

        return new DataResponse([]);

      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: AmazonAdsAccount) {
    const adAccounts: AmazonAdsSubAccount[] = []; // account.profiles || [];

    const configs = adAccounts.map(a => ({profile_id: a.id}));

    const tasks: Dictionary<Omit<AmazonAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }

  private adAccountName(adAccount: AmazonAdsSubAccount) {
    return `${adAccount.name} - ${amazonMWSMarketplaces[adAccount.marketplaceId].name} (${adAccount.id})`;
  }
}
