import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {SnapchatAccount, SnapchatOAuthProvider} from './snapchat.oauth';
const moment = require('moment-timezone');
import * as url from 'url';
import {BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {
  attributionWindows,
  breakdownLevel,
  conversionTypeOptions,
  snapchatAccountReportTypes,
  snapchatAdditionalMetrics,
  snapchatAttributionReportTypes,
  snapchatBreakdownDimensions,
  snapchatBreakdownMetrics,
  snapchatConversionMetrics,
  snapchatCoreMetrics,
} from './snapchat.config';
import {Request} from 'express';
import {toShortISO} from '../../../../shared/utils/date/date';
import {accountsService} from '../../services';
import {flatArrayList} from '../../utils/flat-array/flat-array';

export type SnapchatType =
  | 'campaigns'
  | 'adsquads'
  | 'ads'
  | 'creatives'
  | 'stats'
  | 'stats_country'
  | 'stats_region'
  | 'stats_gender_age_bucket';

export interface SnapchatReportDataConfig extends ReportDataConfig {
  type: SnapchatType;
  ad_account: string;
  page?: string;
  attribution_windows?: string;
  conversion_type?: string;
}

export interface SnapchatSubAccount {
  advertiser_organization_id: string;
  agency_representing_client: boolean;
  billing_center_id: string;
  billing_type: string;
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

export class SnapchatConnector extends MigratedDataConnector<SnapchatAccount, SnapchatOAuthProvider> {
  configMainKey = 'ad_account';

  dontFetch = new Set<SnapchatType>(['stats_country', 'stats_region', 'stats_gender_age_bucket']);
  dateRangeSensitive = {
    stats: 31,
    stats_country: Infinity, // total by date range. don't split.
    stats_region: Infinity,
    stats_gender_age_bucket: Infinity,
  };
  dateRangeInvariant = new Set(['campaigns', 'adsquads', 'ads', 'creatives']);
  dateRangeExclusive = new Set(['stats', 'stats_country', 'stats_region', 'stats_gender_age_bucket']);

  tablesPriority = [
    'stats',
    'stats_country',
    'stats_region',
    'stats_gender_age_bucket',
    'campaigns',
    'adsquads',
    'ads',
    'creatives',
  ];
  tablesJoin = {
    stats: {
      ads: {
        isUnique: true,
        keys: ['ad_id'],
        extra: {
          adsquads: {
            isUnique: true,
            keys: ['ad_squad_id'],
            extra: {
              campaigns: {
                isUnique: true,
                keys: ['campaign_id'],
              },
            },
          },
          creatives: {
            isUnique: true,
            keys: ['creative_id'],
          },
        },
      },
    },
    ads: {
      adsquads: {
        isUnique: true,
        keys: ['ad_squad_id'],
        extra: {
          campaigns: {
            isUnique: true,
            keys: ['campaign_id'],
          },
        },
      },
      creatives: {
        isUnique: true,
        keys: ['creative_id'],
      },
    },
    adsquads: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    stats_country: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    stats_region: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    stats_gender_age_bucket: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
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
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    sourceNames: ['SNAP_ADS'],
    appsScriptId: '1ot7Vz9_u-udvcEKbmUMdhpxS-5jHqiZlaT9RTf_B9ZoKaLxLwwWTUAMJ',
    deploymentId: 'AKfycby4GYbWLHFffVCJemsBODSnz2aCHycxK2Vgx66K7nCuXbSArUFanWAGzWui0ZAxHqLA',
    templateId: 'a56ec082-f627-4937-b751-3726f4d50e10',
  };

  reportTypes: SnapchatType[] = snapchatAccountReportTypes.concat(snapchatAttributionReportTypes);

  constructor() {
    super('snapchat', new SnapchatOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: SnapchatSubAccount[] = (req as any).accountSnapshot.get('adAccounts') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these snapchat accounts. Please reconnect. | ');
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    // Add currency field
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

  async accounts(token: Token): Promise<SnapchatSubAccount[]> {
    const organizationsReq = await this.provider.request('me/organizations', token, 'organizations');
    const organizations = organizationsReq.data.organizations;

    const reducedOrganizations = organizations.map((org: any) => ({
      organization_id: org.organization.id,
      organization_name: org.organization.name,
    }));

    const accounts: any = await Promise.all(
      reducedOrganizations.map(async (org: any) => {
        const adAccounts = await this.provider.requestSync(
          `organizations/${org.organization_id}/adaccounts`,
          token,
          'adaccounts',
          {
            limit: 1000,
          }
        );

        return adAccounts
          .filter(a => a.adaccount.status === 'ACTIVE')
          .map(account => {
            return {
              ...org,
              ...account.adaccount,
            };
          });
      })
    );

    return accounts.reduce((a: SnapchatSubAccount[], b: SnapchatSubAccount[]) => a.concat(b), []);
  }

  getConfigName(account: SnapchatAccount, config: any) {
    const accounts = account.adAccounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: SnapchatAccount): Promise<ConfigItem[]> {
    const adAccounts = await this.accounts(account.token);

    await accountsService.update(this.provider.id(account), {adAccounts});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Ad Accounts',
        helpText: 'Select the ad accounts you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'conversion_type',
        displayName: 'Show conversion metrics by',
        helpText: 'Select report conversion metrics by',
        integrations: {
          ga: false,
        },
        options: Object.entries(conversionTypeOptions).map(([value, label]) => ({label: label, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'attribution_windows',
        displayName: 'Attribution Windows',
        helpText: 'Select the attribution to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(attributionWindows).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  buildData(res: any, granularity: string, breakdown: string) {
    const report: any[] = [];
    const resByLevel =
      granularity === 'DAY'
        ? res.timeseries_stats[0].timeseries_stat.breakdown_stats[breakdown]
        : res.total_stats[0].total_stat.breakdown_stats[breakdown];
    resByLevel.forEach((objLevel: any) => {
      const data = granularity === 'DAY' ? objLevel.timeseries : [objLevel];
      data.forEach((datum: any) => {
        const stats = datum.stats;

        stats.spend = stats.spend ? stats.spend / 1000000 : null;
        stats.conversion_purchases_value = stats.conversion_purchases_value
          ? stats.conversion_purchases_value / 1000000
          : null;
        breakdown = breakdown === 'adsquad' ? 'ad_squad' : breakdown;
        const id = breakdown + '_id';

        report.push({
          date: toShortISO(datum.start_time),
          [id]: objLevel.id,
          ...stats,
        });
      });
    });

    return report;
  }

  buildDataTotal(res: any, type: SnapchatType) {
    const date = toShortISO(res.start_time);
    const report: any[] = [];
    res.breakdown_stats.campaign.forEach((campaign: any) => {
      const campaign_id = campaign.id;
      const data = campaign.dimension_stats;
      data.forEach((datum: any) => {
        switch (type) {
          case 'stats_country':
            datum.country = datum.country.toUpperCase();
            break;
          case 'stats_region':
            datum.region = datum.region.toUpperCase();
            break;
        }

        datum.spend = datum.spend ? datum.spend / 1000000 : null;
        datum.conversion_purchases_value = datum.conversion_purchases_value
          ? datum.conversion_purchases_value / 1000000
          : null;

        report.push({
          date,
          campaign_id,
          ...datum,
        });
      });
    });

    return report;
  }

  extractAttributionWindow(attribution_windows: string | undefined) {
    const windows: Dictionary = {};
    if (attribution_windows) {
      const windowsArray = attribution_windows.split(',');
      windows.swipe_up_attribution_window = windowsArray[0];
      windows.view_attribution_window = windowsArray[1];
    }
    return windows;
  }

  // Level priority by order in this dictionary
  requestLevel(fields: string[]): string {
    const level: Dictionary<string[]> = breakdownLevel;
    const subsetTypes: Dictionary<string[]> = {};

    Object.entries(level).forEach(([level, f]) => (subsetTypes[level] = subsetFields(f, fields)));
    const allFields: Set<string> = new Set(flatArrayList(Object.values(subsetTypes)));
    return Object.keys(level).filter(l => subsetTypes[l].length === allFields.size)[0];
  }

  async reportData(
    account: SnapchatAccount,
    dateRange: DateRange,
    config: SnapchatReportDataConfig
  ): Promise<DataResponse> {
    const adAccount = (account.adAccounts || []).find(a => a.id === config.ad_account);
    if (!adAccount) {
      throw new UnrecoverableError('Ad account not found');
    }

    // use adAccount timezone (API demands)
    const timezone = adAccount.timezone;
    const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).format();
    const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).format();

    let req: DataResponse, res: any, report: any[], windows: Dictionary, action_report_time: string;
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(
          config.page || `adaccounts/${config.ad_account}/campaigns`,
          account.token,
          'campaigns',
          {
            limit: 1000,
          },
          Boolean(config.page)
        );
        res = req.data.campaigns;

        report = res.map((entity: any) => {
          const fixed = entity['campaign'];
          fixed.campaign_id = fixed.id;
          fixed.campaign_name = fixed.name;
          fixed.campaign_status = fixed.status;
          fixed.campaign_daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null; // name changed because of join - common field with adsquads
          fixed.lifetime_spend_cap = fixed.lifetime_spend_cap_micro ? fixed.lifetime_spend_cap_micro / 1000000 : null;
          delete fixed.id;
          delete fixed.name;
          delete fixed.status;
          delete fixed.daily_budget_micro;
          delete fixed.lifetime_spend_cap_micro;
          delete fixed.ad_account_id; // got 'ad_account' from config

          return fixed;
        });

        return new DataResponse(report, req.extras);
      case 'adsquads':
        req = await this.provider.request(
          config.page || `adaccounts/${config.ad_account}/adsquads`,
          account.token,
          'adsquads',
          {
            limit: 1000,
          },
          Boolean(config.page)
        );
        res = req.data.adsquads;

        report = res.map((entity: any) => {
          const fixed = entity['adsquad'];
          fixed.ad_squad_id = fixed.id;
          fixed.ad_squad_name = fixed.name;
          fixed.ad_squad_status = fixed.status;
          fixed.daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null;
          fixed.bid = fixed.bid_micro ? fixed.bid_micro / 1000000 : null;
          delete fixed.id;
          delete fixed.name;
          delete fixed.status;
          delete fixed.daily_budget_micro;
          delete fixed.bid_micro;

          if ('targeting' in fixed) {
            delete fixed.targeting;
          }

          return fixed;
        });

        return new DataResponse(report, req.extras);
      case 'ads':
        req = await this.provider.request(
          config.page || `adaccounts/${config.ad_account}/ads`,
          account.token,
          'ads',
          {
            limit: 1000,
          },
          Boolean(config.page)
        );
        res = req.data.ads;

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
        req = await this.provider.request(
          config.page || `adaccounts/${config.ad_account}/creatives`,
          account.token,
          'creatives',
          {
            limit: 1000,
          },
          Boolean(config.page)
        );
        res = req.data.creatives;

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
      // stats in ads level. join with tables campaigns and adsquads to get other levels
      case 'stats':
        let granularity = 'DAY',
          breakdown = 'ad';
        if (config.fields) {
          granularity = !config.fields.includes('date') ? 'TOTAL' : 'DAY';
          breakdown = this.requestLevel(config.fields);
        }

        action_report_time = config.conversion_type ? config.conversion_type : 'conversion';
        windows = this.extractAttributionWindow(config.attribution_windows);
        req = await this.provider.request(`adaccounts/${config.ad_account}/stats`, account.token, 'stats', {
          action_report_time,
          ...windows,
          granularity,
          breakdown,
          conversion_source_types: 'total,web,app,offline', // conversion breakout, add column for each type
          start_time: start,
          end_time: end,
          fields: subsetFields(
            snapchatCoreMetrics.concat(snapchatConversionMetrics).concat(snapchatAdditionalMetrics),
            config.fields
          ).join(','),
        });
        res = req.data;
        report = this.buildData(res, granularity, breakdown);

        return new DataResponse(report);
      // Total by date range - in campaign level
      case 'stats_country':
      case 'stats_region':
      case 'stats_gender_age_bucket':
        action_report_time = config.conversion_type ? config.conversion_type : 'conversion';
        windows = this.extractAttributionWindow(config.attribution_windows);
        req = await this.provider.request(`adaccounts/${config.ad_account}/stats`, account.token, 'stats', {
          action_report_time,
          ...windows,
          granularity: 'TOTAL',
          breakdown: 'campaign',
          report_dimension: snapchatBreakdownDimensions[config.type],
          conversion_source_types: 'total,web,app,offline', // conversion breakout, add column for each type
          start_time: start,
          end_time: end,
          fields: subsetFields(snapchatBreakdownMetrics.concat(snapchatConversionMetrics), config.fields).join(','),
        });
        res = req.data.total_stats[0].total_stat;

        report = this.buildDataTotal(res, config.type);

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: SnapchatAccount) {
    const adAccounts = account.adAccounts || [];

    const configs = adAccounts.map(a => ({ad_account: a.id}));
    const attributionsConfigs = adAccounts.map(a => ({
      ad_account: a.id,
      attribution_windows: '',
      conversion_type: '',
    }));

    const tasks: Dictionary<Omit<SnapchatReportDataConfig, keyof ReportDataConfig>[]> = {};
    snapchatAccountReportTypes.forEach(t => (tasks[t] = configs));
    snapchatAttributionReportTypes.forEach(t => (tasks[t] = attributionsConfigs));

    return tasks;
  }

  async formatReportData(data: Dictionary[], account?: SnapchatAccount, config?: any) {
    if (account && config && config.fields.includes('currency')) {
      const allAccounts: SnapchatSubAccount[] = account.adAccounts || [];

      const currencies: Dictionary = {};
      allAccounts.map(a => (currencies[a.id] = a.currency));

      data.forEach(datum => (datum['currency'] = currencies[datum[this.configMainKey]]));
    }

    return data;
  }

  private adAccountName(adAccount: SnapchatSubAccount) {
    return `${adAccount.name} - ${adAccount.organization_name}`;
  }
}
