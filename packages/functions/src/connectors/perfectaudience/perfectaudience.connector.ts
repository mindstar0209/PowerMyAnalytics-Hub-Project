import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {PerfectAudienceAccount, PerfectAudienceOAuthProvider} from './perfectaudience.oauth';
import {Token} from 'simple-oauth2';
import {CriteoAccount} from '../criteo/criteo.oauth';
import {ConfigItem} from '../../../../shared/types/connector';
import * as url from 'url';
import {toShortISO} from '../../../../shared/utils/date/date';
import {accountsService} from '../../services';

type PerfectAudienceType = 'campaigns' | 'ads' | 'ad_data';

export interface PerfectAudienceReportDataConfig extends ReportDataConfig {
  type: PerfectAudienceType;
  site_id: string;
}

export interface PerfectAudienceSubAccount {
  id: string;
  name: string;
  url: string;
}

export class PerfectAudienceConnector extends DataConnector<
  PerfectAudienceAccount,
  PerfectAudienceOAuthProvider,
  PerfectAudienceReportDataConfig
> {
  wwwConnectorId = 'sharpspring';

  configMainKey = 'site_id';

  lifetimeReporting: any = {
    campaigns: ['date', ['campaign_nid']],
    ads: ['date', ['ad_nid']],
  };

  dateRangeInvariant = new Set<PerfectAudienceType>(['ad_data']);

  tablesPriority: PerfectAudienceType[] = ['campaigns', 'ads', 'ad_data'];
  tablesJoin = {
    ads: {
      ad_data: {
        isUnique: true,
        keys: ['ad_id'],
      },
    },
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_campaign_name'],
    adContent: ['utm_content'],
    keyword: ['utm_term'],
    adDestinationUrl: ['click_url'],
    adCost: ['costs'],
    adClicks: ['clicks'],
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    sourceNames: ['SHARP_SPRING'],
    appsScriptId: '1GmrfAh_MDjbzqIiOS1Cttww1MNjiJ87md7yfgCVYPwroKpZz5NAhLPSP',
    deploymentId: 'AKfycbyTbmUgMCEiMbj1LQ66tP6k8xcLjgefxLowATuQzMoSjWhv2f5gLmhEujyxbPU9AyPm',
    templateId: '46cd74c1-ed4a-4faf-b26e-9806f9544679',
  };

  reportTypes: PerfectAudienceType[] = ['campaigns', 'ads', 'ad_data'];

  constructor() {
    super('perfectaudience', new PerfectAudienceOAuthProvider());
    this.init();
  }

  async sites(token: Token): Promise<PerfectAudienceSubAccount[]> {
    const req = await this.provider.request('sites', token, 'report');
    const res = req.data;

    return res.sites.map((site: any) => {
      return {
        id: site._id,
        name: site.name,
        url: site.url,
      };
    });
  }

  getConfigName(account: PerfectAudienceAccount, config: any) {
    const accounts = account.sites || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: CriteoAccount): Promise<ConfigItem[]> {
    const sites: any[] = await this.sites(account.token);
    await accountsService.update(this.provider.id(account), {sites});

    return [
      {
        type: 'SELECT_SINGLE',
        name: this.configMainKey,
        displayName: 'Sites',
        helpText: 'Select the site you want to report on',
        options: sites.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
    ];
  }

  async reportData(
    account: PerfectAudienceAccount,
    dateRange: DateRange,
    config: PerfectAudienceReportDataConfig
  ): Promise<DataResponse> {
    const today = toShortISO(new Date());

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns': // lifetime
      case 'ads': // lifetime
        const singular = config.type.substr(0, config.type.length - 1); // type is plural.

        req = await this.provider.request(`reports/${singular}_report`, account.token, {
          interval: 'lifetime',
          site_id: config.site_id,
        });

        res = req.data;
        report = res.report.map((datum: any) => {
          datum.date = today;
          return datum;
        });

        return new DataResponse(report);
      case 'ad_data':
        req = await this.provider.request('ads', account.token, {
          site_id: config.site_id,
        });

        res = req.data;
        report = res.ads.map((ad: any) => {
          ad.ad_id = ad._id;
          delete ad._id;

          const utm: any = {};
          // destination_url not always contains utm data. utm_source is required
          if (ad.click_url.indexOf('utm') > -1) {
            const params = new url.URLSearchParams(url.parse(ad.click_url).query || undefined);
            utm.source = params.get('utm_source');
            utm.medium = params.get('utm_medium');
            utm.campaign = params.get('utm_campaign');
            utm.content = params.get('utm_content');
            utm.term = params.get('utm_term');
          }

          return {
            ...ad,
            utm,
          };
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: PerfectAudienceAccount) {
    const sites = account.sites || [];

    const configs = sites.map(a => ({site_id: a.id}));

    const tasks: Dictionary<Omit<PerfectAudienceReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private adAccountName(adAccount: PerfectAudienceSubAccount) {
    return adAccount.name + ' (' + adAccount.url + ')';
  }
}
