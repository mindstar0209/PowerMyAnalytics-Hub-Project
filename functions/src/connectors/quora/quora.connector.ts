import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {AdRollAccount} from '../adroll/adroll.oauth';
import {AccountsService} from '../../services/accounts.service';
import {QuoraAccount, QuoraOAuthProvider} from './quora.oauth';

type QuoraType =
  'campaigns'
  | 'adsquads'
  | 'ads'
  | 'creatives'
  | 'stats'
  | 'stats_geo'
  | 'stats_gender'
  | 'stats_age_bucket';

export interface QuoraReportDataConfig extends ReportDataConfig {
  type: QuoraType;
  account_id: string;
  page?: string;
}

export interface QuoraSubAccount {
  // advertiser_organization_id: string;
  // agency_representing_client: boolean;
  // billing_center_id: string;
  // billing_type: string;
  // campaigns?: SnapchatAccountsCampaign[];
  // client_paying_invoices: boolean;
  // created_at: Date;
  // currency: string;
  // funding_source_ids: string[];
  id: string;
  name: string;
  // organization_id: string;
  // organization_name: string;
  // status: string;
  // timezone: string;
  // type: string;
  // updated_at: Date;
}

export interface QuoraAccountsCampaign {
  campaign_id: string;
  changed: Date;
  start: Date;
}

export class QuoraConnector extends DataConnector<QuoraAccount, QuoraOAuthProvider> {
  configMainKey = 'account_id';

  dateRangeInvariant = new Set(['campaigns', 'adsquads', 'ads', 'creatives']);
  dateRangeExclusive = new Set(['stats']);

  tablesPriority = ['campaigns', 'adsquads', 'ads', 'stats'];
  tablesJoin = {
    stats: {
      ads: {
        keys: ['ad_id'],
        extra: {
          adsquads: {
            keys: ['ad_squad_id'],
            extra: {
              campaigns: {
                keys: ['campaign_id']
              }
            }
          },
          creatives: {
            keys: ['creative_id']
          }
        }
      }
    },
    ads: {
      adsquads: {
        keys: ['ad_squad_id'],
        extra: {
          campaigns: {
            keys: ['campaign_id']
          }
        }
      },
      creatives: {
        keys: ['creative_id']
      }
    },
    adsquads: {
      campaigns: {
        keys: ['campaign_id']
      }
    },
    stats_geo: {
      campaigns: {
        keys: ['campaign_id']
      }
    },
    stats_gender: {
      campaigns: {
        keys: ['campaign_id']
      }
    },
    stats_age_bucket: {
      campaigns: {
        keys: ['campaign_id']
      }
    }
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content', 'ad_squad_name'],
    keyword: ['utm_term'],
    adDestinationUrl: ['destination_url'],
    adCost: ['spend'],
    adClicks: ['swipes'],
    impressions: ['impressions']
  };

  dataStudioConfig = {
    appsScriptId: '1ot7Vz9_u-udvcEKbmUMdhpxS-5jHqiZlaT9RTf_B9ZoKaLxLwwWTUAMJ', // TODO
    deploymentId: 'AKfycby4GYbWLHFffVCJemsBODSnz2aCHycxK2Vgx66K7nCuXbSArUFanWAGzWui0ZAxHqLA', // TODO
    templateId: '8e08939a-774c-4c79-a3ce-cbed63be65a0' // TODO
  };

  reportTypes: QuoraType[] = ['campaigns', 'adsquads', 'ads', 'creatives', 'stats', 'stats_geo', 'stats_gender', 'stats_age_bucket'];

  constructor() {
    super('quora', new QuoraOAuthProvider());
  }

  // async schema(req?: Request, ttl: number = hourTime): Promise<SchemaItem[]> {
  //   const schema = await super.schema(req, ttl);
  //
  //   if (req && 'accountSnapshot' in req) {
  //     const config = this.getReqConfig(req);
  //     const relevantAccountId = config[this.configMainKey];
  //     console.log('relevantAccountId', relevantAccountId);
  //
  //     const accounts = (req as any).accountSnapshot.get('adAccounts') || [];
  //     const account = accounts.filter(({id}: any) => id === relevantAccountId);
  //     if (!account) {
  //       throw new BadRequestError('You seem to not have access to this snapchat account');
  //     }
  //
  //     const currency = account.currency || 'USD';
  //
  //     schema.forEach(f => {
  //       if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
  //         f.semantics.semanticType = `CURRENCY_${currency}`
  //       }
  //     });
  //   }
  //
  //   return schema;
  // }

  async accounts(token: Token): Promise<QuoraSubAccount[]> {
    return [];
  }

  private adAccountName(adAccount: QuoraSubAccount) {
    return `${adAccount.name}`
  }

  getConfigName(account: QuoraAccount, config: any) {
    const accounts = account.accounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(account);
  }

  async accountConfig(account: AdRollAccount): Promise<ConfigItem[]> {
    const adAccounts = await this.accounts(account.token);

    // update database with ad accounts with list of campaigns ids
    await AccountsService.update(this.provider.id(account), {adAccounts: adAccounts});
    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Ad Accounts',
      helpText: 'Select the ad account you want to report on',
      options: adAccounts.map(a => ({
        label: this.adAccountName(a),
        value: a.id
      }))
    }]
  }

  async reportData(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig): Promise<DataResponse> {
    // use adAccount timezone
    // const timezone = adAccount.timezone;
    // const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).format();
    // const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).format();

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(config.page || `accounts/`, account.token, 'campaigns');
        res = (req.data as any);

        report = res;

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: QuoraAccount) {
    const adAccounts = account.accounts || [];

    const configs = adAccounts.map(a => ({account_id: a.id}));

    const tasks: Dictionary<Omit<QuoraReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
