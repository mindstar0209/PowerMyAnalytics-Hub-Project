import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {fixKeysName} from '../../utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {PerfectAudienceAccount, PerfectAudienceOAuthProvider} from './perfectaudience.oauth';
import {Token} from 'simple-oauth2';
import {CriteoAccount} from '../criteo/criteo.oauth';
import {ConfigItem} from '../../../../shared/types/connector';
import {AccountsService} from '../../services/accounts.service';

type PerfectaudienceType = 'campaigns' | 'ads' | 'ad_data';
const perfectaudienceTypes: PerfectaudienceType[] = ['campaigns', 'ads', 'ad_data'];

interface PerfectAudienceReportDataConfig extends ReportDataConfig {
  type: PerfectaudienceType;
  site_id: string;
}

export interface PerfectAudienceSite {
  id: string;
  name: string;
  url: string;
}

export class PerfectAudienceConnector extends DataConnector<PerfectAudienceAccount, PerfectAudienceOAuthProvider, PerfectAudienceReportDataConfig> {
  configMainKey = 'site_id';

  lifetimeReporting: any = {
    campaigns: ['date', ['campaign_nid']],
    ads: ['date', ['ad_nid']]
  };

  dateRangeInvariant = new Set(['ad_data']);

  tablesPriority: PerfectaudienceType[] = ['campaigns', 'ads', 'ad_data'];
  tablesJoin =  {
    ads: {
      ad_data: {
        keys: ['ad_id'],
      }
    }
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_campaign_name'],
    // adwordsCampaignID: ['campaign_campaign_id'],
    // adwordsCriteriaID: ['ad_id'],
    adContent: ['utm_content'],
    adDestinationUrl: ['click_url'],
    adCost: ['costs'],
    adClicks: ['clicks'],
    impressions: ['impressions']
  };

  appsScriptIds = ['1GmrfAh_MDjbzqIiOS1Cttww1MNjiJ87md7yfgCVYPwroKpZz5NAhLPSP'];
  dataStudioDeployment = 'AKfycbyTbmUgMCEiMbj1LQ66tP6k8xcLjgefxLowATuQzMoSjWhv2f5gLmhEujyxbPU9AyPm';

  constructor() {
    super('perfectaudience', new PerfectAudienceOAuthProvider());
  }

  async sites(token: Token) {
    const req = await this.provider.request('sites', token, 'report');
    const res = req.data as any;

    return res.sites.map((site: any) => {
      return {
        id: site._id,
        name: site.name,
        url: site.url,
      };
    });
  }

  async accountConfig(account: CriteoAccount): Promise<ConfigItem[]> {
    const sites: any[] = await this.sites(account.token);
    await AccountsService.update(this.provider.id(account), {sites});

    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Sites',
      helpText: 'Select the site you want to report on',
      options: sites.map(a => ({label: a.name + ' (' + a.url + ')', value: a.id}))
    }]
  }

  async reportData(account: WalmartAccount, dateRange: DateRange, config: WalmartReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const today = new Date();

    let res;
    switch (config.type) {
      case 'inventory':
        res = (await this.provider.request('/v3/getReport', account.token, 'report', 'GET', undefined, {
          type: 'item'
        })).filter((item: any) => item['PARTNER ID']);

        const builtData = res.map((item: any) => {
          const fixed = fixKeysName(item);

          fixed.date = today;
          fixed.OFFER_START_DATE = this.buildWalmartDay(fixed.OFFER_START_DATE);
          fixed.OFFER_END_DATE = this.buildWalmartDay(fixed.OFFER_END_DATE);
          fixed.ITEM_CREATION_DATE = this.buildWalmartDay(fixed.ITEM_CREATION_DATE);
          fixed.ITEM_LAST_UPDATED = this.buildWalmartDay(fixed.ITEM_LAST_UPDATED);

          return fixed;
        });

        return new DataResponse(builtData);
      case 'orders':
        res = await this.provider.request('/v3/orders', account.token, 'orders', 'GET', undefined, {
          createdStartDate: start,
          createdEndDate: end,
          limit: 200
        });

        return new DataResponse(this.buildDataOrders(res));
      case 'returns':
        res = await this.provider.request('/v3/returns', account.token, 'returns', 'GET', undefined, {
          returnCreationStartDate: start,
          returnCreationEndDate: end,
          limit: 200
        });
        return new DataResponse(this.buildDataReturns(res));

      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: PerfectAudienceAccount): Promise<Dictionary<any[]>> {
    const sites = account.sites || [];

    const configs = sites.map(a => ({sites_id: a.id}));

    const tasks: Dictionary<Omit<PerfectAudienceReportDataConfig, keyof ReportDataConfig>[]> = {};
    perfectaudienceTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
