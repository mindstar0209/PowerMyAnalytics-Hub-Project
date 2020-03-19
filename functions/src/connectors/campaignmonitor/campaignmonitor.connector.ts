import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {AdRollAccount} from '../adroll/adroll.oauth';
import {AccountsService} from '../../services/accounts.service';
import * as moment from 'moment-timezone';
import * as url from 'url';
import {BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {
  snapchatBreakdownFields,
  snapchatBreakdownMetrics,
  snapchatConversionMetrics,
  snapchatCoreMetrics
} from './snapchat.config';
import {Request} from 'express';
import {hourTime, toShortISO} from '../../../../shared/utils/date/date';
import {SchemaItem} from '../../utils/schema-maker/schema-maker';
import {CampaignMonitorAccount, CampaignMonitorOAuthProvider} from './campaignmonitor.oauth';

type CampaignMonitorType =
  'campaigns'
  | 'adsquads'
  | 'ads'
  | 'creatives'
  | 'stats'
  | 'stats_geo'
  | 'stats_gender'
  | 'stats_age_bucket';

export interface CampaignMonitorReportDataConfig extends ReportDataConfig {
  type: CampaignMonitorType;
  account_id: string;
  // page?: string;
}

export interface CampaignMonitorSubAccount {
  id: string;
  name: string;
  campaigns?: CampaignMonitorAccountsCampaign[];
  currency: string;
  timezone: string;
}

export interface CampaignMonitorAccountsCampaign {
  campaign_id: string;
  changed: Date;
  start: Date;
}

export class CampaignMonitorConnector extends DataConnector<CampaignMonitorAccount, CampaignMonitorOAuthProvider> {
  configMainKey = 'account_id';

  lifetimeReporting: any = {
    // stats_geo: ['date', ['campaign_id', 'country', 'region']],
  };

  dataStudioConfig = {
    appsScriptId: '1ot7Vz9_u-udvcEKbmUMdhpxS-5jHqiZlaT9RTf_B9ZoKaLxLwwWTUAMJ', // TODO
    deploymentId: 'AKfycby4GYbWLHFffVCJemsBODSnz2aCHycxK2Vgx66K7nCuXbSArUFanWAGzWui0ZAxHqLA', // TODO
    templateId: '8e08939a-774c-4c79-a3ce-cbed63be65a0' // TODO
  };

  reportTypes: CampaignMonitorType[] = ['campaigns', 'adsquads', 'ads', 'creatives', 'stats', 'stats_geo', 'stats_gender', 'stats_age_bucket'];

  constructor() {
    super('campaignmonitor', new CampaignMonitorOAuthProvider());
  }

  async schema(req?: Request, ttl: number = hourTime): Promise<SchemaItem[]> {
    const schema = await super.schema(req, ttl);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountId = config[this.configMainKey];
      console.log('relevantAccountId', relevantAccountId);

      const accounts = (req as any).accountSnapshot.get('accounts') || [];
      const account = accounts.filter(({id}: any) => id === relevantAccountId);
      if (!account) {
        throw new BadRequestError('You seem to not have access to this snapchat account');
      }

      const currency = account.currency || 'USD';

      schema.forEach(f => {
        if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
          f.semantics.semanticType = `CURRENCY_${currency}`
        }
      });
    }

    return schema;
  }

  async accounts(token: Token): Promise<CampaignMonitorSubAccount[]> {
    const organizationsReq = await this.provider.request(`me/organizations`, token, 'organizations');
    const organizations = (organizationsReq.data as any).organizations;

    const reducedOrganizations = organizations.map((org: any) => ({
      organization_id: org.organization.id,
      organization_name: org.organization.name
    }));

    const accounts: any = await Promise.all(reducedOrganizations.map(async (org: any) => {
      const adAccounts = await this.provider.requestSync(`organizations/${org.organization_id}/adaccounts`, token, 'adaccounts', {
        limit: 1000
      });

      return adAccounts.filter(a => a.adaccount.status === 'ACTIVE').map(account => {
        return {
          ...org,
          ...account.adaccount
        }
      });
    }));

    return accounts.reduce((a: CampaignMonitorSubAccount[], b: CampaignMonitorSubAccount[]) => a.concat(b), []);
  }

  private adAccountName(adAccount: CampaignMonitorSubAccount) {
    return `${adAccount.name} - ${adAccount.organization_name} (${adAccount.campaigns ? adAccount.campaigns.length : 0} campaigns)`
  }

  getConfigName(account: CampaignMonitorAccount, config: any) {
    const accounts = account.adAccounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: AdRollAccount): Promise<ConfigItem[]> {
    const adAccounts = await this.accounts(account.token);

    // update database with ad accounts with list of campaigns ids
    const reducedAdAccounts = await Promise.all(adAccounts.map(async a => {
      let campaigns;
      try {
        campaigns = await this.provider.requestSync(`adaccounts/${a.id}/campaigns`, account.token, 'campaigns', {
          limit: 1000
        });
      } catch (e) { // weird error for some adAccounts
        console.error(e);
        console.error(a.id)
      }

      // ACTIVE campaigns get null in dates params
      const reducedCampaigns = campaigns ? campaigns.map(c => {
        return c.campaign.status === 'PAUSED' ? {
          campaign_id: c.campaign.id,
          changed: c.campaign.updated_at,
          start: c.campaign.start_time
        } : {campaign_id: c.campaign.id, changed: null, start: null};
      }) : [];

      return {...a, campaigns: reducedCampaigns};
    }));

    await AccountsService.update(this.provider.id(account), {adAccounts: reducedAdAccounts});
    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Ad Accounts',
      helpText: 'Select the ad account you want to report on',
      options: reducedAdAccounts.filter(a => a.campaigns.length > 0).map(a => ({
        label: this.adAccountName(a),
        value: a.id
      }))
    }]
  }

  buildData(res: any[]) {
    const report: any[] = [];
    res.forEach(resByCampaign => {
      const resByAd = resByCampaign.timeseries_stats[0].timeseries_stat.breakdown_stats.ad;
      resByAd.forEach((ad: any) => {
        const data = ad.timeseries;
        data.forEach((datum: any) => {
          const stats = datum.stats;
          const spend = stats.spend / 1000000;
          const conversion_purchases_value = stats.conversion_purchases_value / 1000000;
          delete stats.spend;
          delete stats.conversion_purchases_value;

          report.push({
            date: toShortISO(datum.start_time),
            ad_id: ad.id,
            spend,
            conversion_purchases_value,
            ...stats
          })
        })
      })
    });

    return report;
  }

  buildDataLifetime(res: any[]) {
    const report: any[] = [];
    res.forEach(campaign => {
      const campaign_id = campaign.lifetime_stats[0].lifetime_stat.id;
      const data = campaign.lifetime_stats[0].lifetime_stat.dimension_stats;
      data.forEach((datum: any) => {
        const spend = datum.spend / 1000000;
        delete datum.spend;

        report.push({
          date: new Date(),
          campaign_id,
          spend,
          ...datum
        })
      })
    });

    return report;
  }

  buildDataGeoLifetime(res: any[]) {
    const report: any[] = [];
    res.forEach(campaign => {
      const campaign_id = campaign.lifetime_stats[0].lifetime_stat.id;
      const data = campaign.lifetime_stats[0].lifetime_stat.dimension_stats;
      data.forEach((datum: any) => {
        datum.country = datum.country.toUpperCase();
        datum.region = `${datum.country}-${datum.region.toUpperCase()}`;

        const spend = datum.spend / 1000000;
        delete datum.spend;

        report.push({
          date: new Date(),
          campaign_id,
          spend,
          ...datum
        })
      })
    });

    return report;
  }

  async reportData(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorReportDataConfig): Promise<DataResponse> {
    const adAccount = (account.adAccounts || []).find(a => a.id === config.ad_account);
    if (!adAccount) {
      throw new UnrecoverableError('Ad account not found')
    }

    // array of account's campaigns
    const campaigns = adAccount.campaigns;
    if (!campaigns) {
      throw new BadRequestError('Your connected account has no campaigns to report on');
    }

    // use adAccount timezone
    const timezone = adAccount.timezone;
    const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).format();
    const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).format();

    let req: DataResponse, res: any, report: any[], data: any[], campaignsToReport;
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/campaigns`, account.token, 'campaigns', {
          limit: 1000
        }, Boolean(config.page));
        res = (req.data as any).campaigns;

        report = res.map((entity: any) => {
          const fixed = entity['campaign'];
          fixed.campaign_id = fixed.id;
          fixed.campaign_name = fixed.name;
          fixed.campaign_daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null; // name changed because of join - common field with adsquads
          fixed.lifetime_spend_cap = fixed.lifetime_spend_cap_micro ? fixed.lifetime_spend_cap_micro / 1000000 : null;
          delete fixed.id;
          delete fixed.name;
          delete fixed.daily_budget_micro;
          delete fixed.lifetime_spend_cap_micro;
          delete fixed.ad_account_id; // got 'ad_account' from config

          return fixed;
        });

        return new DataResponse(report, req.extras);
      case 'adsquads':
        req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/adsquads`, account.token, 'adsquads', {
          limit: 1000
        }, Boolean(config.page));
        res = (req.data as any).adsquads;

        report = res.map((entity: any) => {
          const fixed = entity['adsquad'];
          fixed.ad_squad_id = fixed.id;
          fixed.ad_squad_name = fixed.name;
          fixed.daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null;
          fixed.bid = fixed.bid_micro ? fixed.bid_micro / 1000000 : null;
          delete fixed.id;
          delete fixed.name;
          delete fixed.daily_budget_micro;
          delete fixed.bid_micro;

          if ('targeting' in fixed) {
            delete fixed.targeting;
          }

          return fixed;
        });

        return new DataResponse(report, req.extras);
      case 'ads':
        req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/ads`, account.token, 'ads', {
          limit: 1000
        }, Boolean(config.page));
        res = (req.data as any).ads;

        report = res.map((entity: any) => {
          const fixed = entity['ad'];
          fixed.ad_id = fixed.id;
          fixed.ad_name = fixed.name;
          delete fixed.id;
          delete fixed.name;

          if ('review_status_reasons' in fixed) {
            fixed.review_status_reasons = fixed.review_status_reasons.join(' ');
          }

          return fixed;
        });

        return new DataResponse(report, req.extras);
      case 'creatives':
        req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/creatives`, account.token, 'creatives', {
          limit: 1000
        }, Boolean(config.page));
        res = (req.data as any).creatives;

        report = res.map((entity: any) => {
          const fixed = entity['creative'];
          fixed.creative_id = fixed.id;
          fixed.creative_name = fixed.name;
          delete fixed.id;
          delete fixed.name;

          if ('composite_properties' in fixed) {
            delete fixed.composite_properties;
          }

          const utm: any = {};
          if ('web_view_properties' in fixed) {
            fixed.destination_url = fixed.web_view_properties.url;
            // destination_url not always contains utm data. utm_source is required
            if (fixed.destination_url.indexOf('utm_source') > -1) {
              const params = new url.URLSearchParams(url.parse(fixed.destination_url).query || undefined);
              utm.source = params.get('utm_source');
              utm.medium = params.get('utm_medium');
              utm.campaign = params.get('utm_campaign');
              utm.content = params.get('utm_content');
              utm.term = params.get('utm_term');
            }
            delete fixed.web_view_properties;
          }

          return {...fixed, utm};
        });

        return new DataResponse(report, req.extras);
      case 'stats': // stats in ads level. join with tables campaigns and adsquads to get other levels
        // find relevant campaigns TODO remove filter? get some data, remove if tasker can take it.
        // campaignsToReport = campaigns.filter(c => !c.changed // ACTIVE campaigns
        //   || (new Date(c.changed) <= dateRange.end && new Date(c.changed) >= dateRange.start) // moved to PAUSED during the date range
        //   || (new Date(c.changed) > dateRange.end && new Date(c.start) < dateRange.end) // move to PAUSED after, but there is a chance that it was ACTIVE during the date range
        // ).map(c => c.campaign_id);
        // if (!campaignsToReport.length) {
        //   return new DataResponse([]);
        // }

        data = await Promise.all(campaigns.map(c => c.campaign_id).map(async campaign => {
          req = await this.provider.request(`campaigns/${campaign}/stats`, account.token, 'stats', {
            breakdown: 'ad', // TODO we can dynamically change the breakdown depends on fields
            granularity: 'DAY', // TODO we can dynamically change the granularity if date is not requested
            start_time: start,
            end_time: end,
            fields: subsetFields(snapchatCoreMetrics.concat(snapchatConversionMetrics), config.fields).join(',')
          });
          return req.data as any;
        }));

        report = this.buildData(data);

        return new DataResponse(report);
      // lifetime - in campaign level
      case 'stats_geo':
      case 'stats_gender':
      case 'stats_age_bucket':
        // find relevant campaigns - ACTIVE campaigns only
        campaignsToReport = campaigns.filter(c => !c.changed).map(c => c.campaign_id);
        if (!campaignsToReport.length) {
          return new DataResponse([]);
        }

        data = await Promise.all(campaignsToReport.map(async campaign => {
          req = await this.provider.request(`campaigns/${campaign}/stats`, account.token, 'stats', {
            // breakdown: 'ad',
            granularity: 'LIFETIME',
            ...snapchatBreakdownFields[config.type],
            fields: subsetFields(snapchatBreakdownMetrics, config.fields).join(',')
          });
          return req.data as any;
        }));

        report = config.type === 'stats_geo' ? this.buildDataGeoLifetime(data) : this.buildDataLifetime(data);

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: CampaignMonitorAccount) {
    const adAccounts = account.adAccounts || [];

    const configs = adAccounts.map(a => ({ad_account: a.id}));

    const tasks: Dictionary<Omit<CampaignMonitorReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
