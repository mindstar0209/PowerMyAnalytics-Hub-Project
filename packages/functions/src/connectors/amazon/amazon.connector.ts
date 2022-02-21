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
import {toShortISO} from "../../../../shared/utils/date/date";
import {flatArrayList} from "../../utils/flat-array/flat-array";

export type AmazonAdsType = 'performance_campaigns' | 'campaigns';

export interface AmazonAdsReportDataConfig extends ReportDataConfig {
  type: AmazonAdsType;
  profile_id: string;
  campaignType?: 'sp' | 'sb' | 'sd' // Sponsored Products, Sponsored Brands, Sponsored Displays
  page?: number;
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

  dateRangeInvariant = new Set<AmazonAdsType>(['campaigns']);
  dateRangeSensitive = { // TODO
    performance_campaigns: 1 // date range must be one day
  };

  // tablesJoin = { // TODO
  //   analytics: {
  //     ads: {
  //       keys: ['PIN_PROMOTION_ID'],
  //       extra: {
  //         ad_groups: {
  //           keys: ['AD_GROUP_ID'],
  //           extra: {
  //             campaigns: {
  //               keys: ['CAMPAIGN_ID']
  //             }
  //           }
  //         }
  //       }
  //     },
  //     ad_groups: {
  //       keys: ['AD_GROUP_ID'],
  //       extra: {
  //         campaigns: {
  //           keys: ['CAMPAIGN_ID']
  //         }
  //       }
  //     },
  //     campaigns: {
  //       keys: ['CAMPAIGN_ID']
  //     }
  //   },
  //   ads: {
  //     ad_groups: {
  //       keys: ['AD_GROUP_ID'],
  //       extra: {
  //         campaigns: {
  //           keys: ['CAMPAIGN_ID']
  //         }
  //       }
  //     },
  //     campaigns: {
  //       keys: ['CAMPAIGN_ID']
  //     }
  //   },
  //   ad_groups: {
  //     campaigns: {
  //       keys: ['CAMPAIGN_ID']
  //     }
  //   }
  // };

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

  reportTypes: AmazonAdsType[] = ['performance_campaigns', 'campaigns'];

  constructor() {
    super('amazon', new AmazonAdsOAuthProvider());
    this.init();
  }

  async profiles(token: Token): Promise<AmazonAdsSubAccount[]> {
    const adAccountsReq = await this.provider.request(`${this.provider.config.apiUrl.ads}v2/profiles`, 'GET', {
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

  buildCampaignsData(data: any[]): any[] {
    return data.map(datum => {
      datum.campaignName = datum.name;
      delete datum.name;
      delete datum.bidding;
      delete datum.creative;

      // build date fields from YYYYMMDD
      ['startDate', 'endDate'].forEach(d => {
        if (datum[d]) {
          datum[d] = datum[d].slice(0, 4) + '-' + datum[d].slice(4, 6) + '-' + datum[d].slice(6, 8);
        }
      });
      datum.status = datum.endDate ? datum.endDate < toShortISO(new Date()) ? 'Ended' : 'Running' : 'Running';


      return datum;
    });
  }

  async reportData(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig) {
    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        const version = config.campaignType === 'sp' ? 'v2/' : '';
        req = await this.provider.request(`${this.provider.config.apiUrl.ads}${version}${config.campaignType}/campaigns`, 'GET', {
          'Amazon-Advertising-API-ClientId': account.token.clientId,
          'Amazon-Advertising-API-Scope': config.profile_id,
          'Authorization': 'Bearer ' + account.token.access_token
        }, null, {
          startIndex: config.page || 0,
          count: 5000
        });
        res = req.data;

        report = this.buildCampaignsData(res);
        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: AmazonAdsAccount) {
    const adAccounts: AmazonAdsSubAccount[] = account.profiles || [];

    const configs = flatArrayList(adAccounts.map(a => ([
      {profile_id: a.id, campaignType: 'sp'},
      {profile_id: a.id, campaignType: 'sb'},
      {profile_id: a.id, campaignType: 'sd'}
    ])), Infinity);

    const tasks: Dictionary<Omit<AmazonAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }

  private adAccountName(adAccount: AmazonAdsSubAccount) {
    return `${adAccount.name} - ${amazonMWSMarketplaces[adAccount.marketplaceId].name} (${adAccount.id})`;
  }
}
