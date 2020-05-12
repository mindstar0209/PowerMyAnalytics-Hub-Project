import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {SnapchatAccount, SnapchatOAuthProvider} from './snapchat.oauth';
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

type SnapchatType =
  'campaigns'
  | 'adsquads'
  | 'ads'
  | 'creatives'
  | 'stats'
  | 'stats_geo'
  | 'stats_gender'
  | 'stats_age_bucket';

export interface SnapchatReportDataConfig extends ReportDataConfig {
  type: SnapchatType;
  ad_account: string;
  page?: string;
}

export interface SnapchatSubAccount {
  advertiser_organization_id: string;
  agency_representing_client: boolean;
  billing_center_id: string;
  billing_type: string;
  campaigns?: SnapchatAccountsCampaign[];
  client_paying_invoices: boolean;
  created_at: Date;
  currency: string;
  funding_source_ids: string[];
  id: string;
  name: string;
  organization_id: string;
  organization_name: string;
  status: string;
  timezone: string;
  type: string;
  updated_at: Date;
}

export interface SnapchatAccountsCampaign {
  campaign_id: string;
  changed: Date;
  start: Date;
}

export class SnapchatConnector extends DataConnector<SnapchatAccount, SnapchatOAuthProvider> {
  configMainKey = 'ad_account';

  lifetimeReporting: any = {
    stats_geo: ['date', ['campaign_id', 'country', 'region']],
    stats_gender: ['date', ['campaign_id', 'gender']],
    stats_age_bucket: ['date', ['campaign_id', 'age_bucket']]
  };

  dateRangeSensitive = {
    campaigns: null,
    adsquads: null,
    ads: null,
    stats: 31,
    stats_geo: null,
    stats_gender: null,
    stats_age_bucket: null
  };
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
    appsScriptId: '1ot7Vz9_u-udvcEKbmUMdhpxS-5jHqiZlaT9RTf_B9ZoKaLxLwwWTUAMJ',
    deploymentId: 'AKfycby4GYbWLHFffVCJemsBODSnz2aCHycxK2Vgx66K7nCuXbSArUFanWAGzWui0ZAxHqLA',
    templateId: '8e08939a-774c-4c79-a3ce-cbed63be65a0'
  };

  reportTypes: SnapchatType[] = ['campaigns', 'adsquads', 'ads', 'creatives', 'stats', 'stats_geo', 'stats_gender', 'stats_age_bucket'];

  constructor() {
    super('snapchat', new SnapchatOAuthProvider());
  }

  async schema(req?: Request, ttl: number = hourTime): Promise<SchemaItem[]> {
    const schema = await super.schema(req, ttl);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: SnapchatSubAccount[] = (req as any).accountSnapshot.get('adAccounts') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('You seem to not have access to one or more of these snapchat accounts');
      }

      this.accountSchemaCurrency(schema, accounts.map(a => a.currency));
    }

    return schema;
  }

  async accounts(token: Token): Promise<SnapchatSubAccount[]> {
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

    return accounts.reduce((a: SnapchatSubAccount[], b: SnapchatSubAccount[]) => a.concat(b), []);
  }

  private adAccountName(adAccount: SnapchatSubAccount) {
    return `${adAccount.name} - ${adAccount.organization_name} (${adAccount.campaigns ? adAccount.campaigns.length : 0} campaigns)`
  }

  getConfigName(account: SnapchatAccount, config: any) {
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

  buildData(res: any[], granularity: string) {
    const report: any[] = [];
    res.forEach(resByCampaign => {
      const resByAd = granularity === 'DAY' ? resByCampaign.timeseries_stats[0].timeseries_stat.breakdown_stats.ad : resByCampaign.total_stats[0].total_stat.breakdown_stats.ad;
      resByAd.forEach((ad: any) => {
        const data = granularity === 'DAY' ? ad.timeseries : [ad];
        data.forEach((datum: any) => {
          const stats = datum.stats;
          stats.spend = stats.spend ? stats.spend / 1000000 : null;
          stats.conversion_purchases_value = stats.conversion_purchases_value ? stats.conversion_purchases_value / 1000000 : null;

          report.push({
            date: toShortISO(datum.start_time),
            ad_id: ad.id,
            ...stats
          })
        })
      })
    });

    return report;
  }

  buildDataAdAccount(res: any, granularity: string) {
    const report: any[] = [];

    const data = granularity === 'DAY' ? res.timeseries_stats[0].timeseries_stat.timeseries : [res.total_stats[0].total_stat];
    data.forEach((datum: any) => {
      const stats = datum.stats;
      stats.spend = stats.spend ? stats.spend / 1000000 : null;
      stats.conversion_purchases_value = stats.conversion_purchases_value ? stats.conversion_purchases_value / 1000000 : null;

      report.push({
        date: toShortISO(datum.start_time),
        ...stats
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
        datum.spend = datum.spend / 1000000;

        report.push({
          date: new Date(),
          campaign_id,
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

        datum.spend = datum.spend / 1000000;

        report.push({
          date: new Date(),
          campaign_id,
          ...datum
        })
      })
    });

    return report;
  }

  async reportData(account: SnapchatAccount, dateRange: DateRange, config: SnapchatReportDataConfig): Promise<DataResponse> {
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

    let req: DataResponse, res: any, report: any[], data: any[], campaignsToReport, granularity: 'DAY' | 'TOTAL';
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

        granularity = 'DAY';
        if (config.fields && !(config.fields.includes('date'))) {
          granularity = 'TOTAL';
        }

        const otherParams: any = {
          granularity,
          start_time: start,
          end_time: end,
          fields: subsetFields(snapchatCoreMetrics.concat(snapchatConversionMetrics), config.fields).join(',')
        };

        if (config.fields && !(config.fields.includes('ad_id'))) { // live requests opt - adAccount level report
          req = await this.provider.request(`adaccounts/${config.ad_account}/stats`, account.token, 'stats', {
            ...otherParams
          });
          data = req.data as any;

          report = this.buildDataAdAccount(data, granularity);
        } else { // ad level report
          data = await Promise.all(campaigns.map(c => c.campaign_id).map(async campaign => {
            req = await this.provider.request(`campaigns/${campaign}/stats`, account.token, 'stats', {
              breakdown: 'ad', // TODO we can dynamically change the breakdown depends on fields
              ...otherParams
            });
            return req.data as any;
          }));

          report = this.buildData(data, granularity);
        }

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

  async queries(account: SnapchatAccount) {
    const adAccounts = account.adAccounts || [];

    const configs = adAccounts.map(a => ({ad_account: a.id}));

    const tasks: Dictionary<Omit<SnapchatReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
