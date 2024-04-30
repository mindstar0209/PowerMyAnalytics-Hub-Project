import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {ConfigItem} from '../../../../shared/types/connector';
import {Token} from 'simple-oauth2';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';
import {PinterestV5Account, PinterestV5OAuthProvider} from './pinterestv5.oauth';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {
  pinterestV5AnalyticDefaultSortBy,
  pinterestV5AnalyticsBreakdowns,
  pinterestV5AnalyticsClaimedContent,
  pinterestV5AnalyticsDevice,
  pinterestV5AnalyticsMetrics,
  pinterestV5AnalyticsPinFormat,
  pinterestV5AnalyticsPinsSortBy,
  pinterestV5AnalyticsVideoPinsSortBy,
} from './pinterestv5.config';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {BadRequestError} from '../../utils/errors/errors';

export type PinterestV5AnalyticsType = 'analytics' | 'analytics_top_pins' | 'analytics_top_video_pins';

export interface PinterestV5AnalyticsReportDataConfig extends ReportDataConfig {
  type: PinterestV5AnalyticsType;
  account_id: string;
  pins_sort_by?: string;
  video_pins_sort_by?: string;
  from_claimed_content?: string;
  pin_format_type?: string; // couldn't by named pin_format because it also a live breakdown
  app_types?: string;
  page?: any;
}

export interface PinterestV5SubAccount {
  id: string;
  name: string;
  currency: string;
}

export class PinterestV5AnalyticsConnector extends DataConnector<
  PinterestV5Account,
  PinterestV5OAuthProvider,
  PinterestV5AnalyticsReportDataConfig
> {
  wwwConnectorId = 'pinterest-analytics';

  configMainKey = 'account_id';

  dontFetch = new Set<PinterestV5AnalyticsType>(['analytics_top_pins', 'analytics_top_video_pins']);

  firstCronDays = 90;

  dateRangeSensitive: TypedDictionary<PinterestV5AnalyticsType, number> = {
    analytics: Infinity,
    analytics_top_pins: Infinity,
    analytics_top_video_pins: Infinity,
  };

  tablesPriority = ['analytics', 'analytics_pins'];

  dataStudioConfig = {
    sourceNames: ['PINTEREST_ANALYTICS'],
    appsScriptId: '1y2FZkpO5kV_BDxLdtsyYeqipveNTDmpsU1luBJt0m8jHCK7HWweno313',
    deploymentId: 'AKfycbw9BnbjTAJ1JvxXLfJxirBV5MovjRde6lhxXX4EpQi65edKUr5p-vPO9cj2wUVmGAHK',
    templateId: '09912a25-8547-4d28-9b7d-a42e3bd19c27',
  };

  reportTypes: PinterestV5AnalyticsType[] = ['analytics', 'analytics_top_pins', 'analytics_top_video_pins'];

  constructor() {
    super('pinterestv5_analytics', new PinterestV5OAuthProvider());
    this.init();
  }

  async accounts(token: Token): Promise<PinterestV5SubAccount[]> {
    const adAccounts = await this.provider.requestSync('ad_accounts', token, {
      page_size: 100,
    });

    return adAccounts.map((account: any) => {
      return {
        id: account.id,
        name: account.name,
        currency: account.currency,
      };
    });
  }

  getConfigName(account: PinterestV5Account, config: any) {
    const accounts = account.adAccounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: PinterestV5Account): Promise<ConfigItem[]> {
    const adAccounts = await this.accounts(account.token);

    await accountsService.update(this.provider.id(account), {adAccounts});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'pins_sort_by',
        displayName: 'Top Pins Sort by',
        helpText: 'Select top pins report sort metric',
        integrations: {
          ga: false,
        },
        options: Object.entries(pinterestV5AnalyticsPinsSortBy).map(([value, label]) => ({label: label, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'video_pins_sort_by',
        displayName: 'Top Video Pins Sort by',
        helpText: 'Select top video pins report sort metric',
        integrations: {
          ga: false,
        },
        options: Object.entries(pinterestV5AnalyticsVideoPinsSortBy).map(([value, label]) => ({label: label, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'from_claimed_content',
        displayName: 'Claimed account',
        helpText:
          'See stats for Pins linked to your claimed accounts like websites, Etsy, Instagram or Youtube. The Other Pins category includes Pins you’ve published or saved that don’t link to any of your claimed accounts',
        integrations: {
          ga: false,
        },
        options: Object.entries(pinterestV5AnalyticsClaimedContent).map(([value, label]) => ({label: label, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'pin_format_type',
        displayName: 'Pin Format',
        helpText: 'Select Pin format to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(pinterestV5AnalyticsPinFormat).map(([value, label]) => ({label: label, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'app_types',
        displayName: 'Device',
        helpText: 'See stats for the different devices your Pinterest traffic is coming from',
        integrations: {
          ga: false,
        },
        options: Object.entries(pinterestV5AnalyticsDevice).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  async reportData(account: PinterestV5Account, dateRange: DateRange, config: PinterestV5AnalyticsReportDataConfig) {
    let req: DataResponse, res: any[] | any, report: any[];

    let metrics: string[] = pinterestV5AnalyticsMetrics[config.type] || [];

    const today = new Date();
    const latest = new Date(new Date().toLocaleString('en-US'));

    // can fetch only 90 days back from today
    const earliest = new Date(today.getTime() - 89 * dayTime);

    if (dateRange.start < earliest) {
      dateRange.start = earliest;
    }

    if (dateRange.end > latest) {
      dateRange.end = latest;
    }

    // if the date range is invalid, return empty data
    if (dateRange.start > dateRange.end) {
      return new DataResponse([]);
    }

    const start = toShortISO(new Date(dateRange.start).toISOString());
    const end = toShortISO(new Date(dateRange.end).toISOString());

    switch (config.type) {
      case 'analytics':
        let configBreakdowns: string[] = [];
        if (config.fields) {
          metrics = subsetFields(metrics, config.fields);
          configBreakdowns = subsetFields(pinterestV5AnalyticsBreakdowns, config.fields);
        }

        let breakdown = 'NO_SPLIT';
        if (configBreakdowns.length) {
          if (configBreakdowns.length === 1) {
            breakdown = configBreakdowns[0];
          } else {
            throw new BadRequestError(`Only one breakdown could be requested (${configBreakdowns.join(',')})`);
          }
        }

        req = await this.provider.request('user_account/analytics', account.token, {
          start_date: start,
          end_date: end,
          ad_account_id: config.account_id,
          from_claimed_content: config.from_claimed_content || 'BOTH',
          pin_format: config.pin_format_type || 'ALL',
          app_types: config.app_types || 'ALL',
          metric_types: metrics,
          split_field: breakdown,
        });
        res = req.data;

        report = Object.entries(res)
          .map(([k, v]: [string, any]) => {
            return v.daily_metrics.map((datum: any) => {
              return {
                date: datum.date,
                [breakdown]: k,
                ...datum.metrics,
              };
            });
          })
          .reduce((a: any[], b: any[]) => a.concat(b), []);

        return new DataResponse(report);
      case 'analytics_top_pins':
      case 'analytics_top_video_pins':
        const path = config.type.split('analytics_')[1];

        req = await this.provider.request(`user_account/analytics/${path}`, account.token, {
          start_date: start,
          end_date: end,
          ad_account_id: config.account_id,
          sort_by:
            (config.type === 'analytics_top_pins' ? config.pins_sort_by : config.video_pins_sort_by) ||
            pinterestV5AnalyticDefaultSortBy[config.type],
          from_claimed_content: config.from_claimed_content || 'BOTH',
          pin_format: config.pin_format_type || 'ALL',
          app_types: config.app_types || 'ALL',
          metric_types: subsetFields(metrics, config.fields),
          num_of_pins: 50,
          // created_in_last_n_days: 30, may support in future (UI have checkbox only for 30 days)
        });
        res = req.data;

        report = await Promise.all(
          (res.pins || []).map(async (datum: any) => {
            // how to fetch pin dimensions for pins that the account do not own - "Other Pins" - it is an issue with the "shared with you" account access permissions, see https://developers.pinterest.com/docs/reference/business-access/#Scopes%20and%20permissions
            let pinDimensionsRes: any = {};
            try {
              const pinDimensionsReq = await this.provider.request(`pins/${datum.pin_id}`, account.token, {
                ad_account_id: config.account_id,
              });
              pinDimensionsRes = pinDimensionsReq.data;

              if (pinDimensionsRes.media) {
                pinDimensionsRes.media =
                  pinDimensionsRes.media.media_type === 'multiple_images'
                    ? pinDimensionsRes.media.items[0].images['600x'].url
                    : pinDimensionsRes.media.images['600x'].url;
              }

              delete pinDimensionsRes.id;
            } catch (e) {
              if (e.message !== '50: Pin not found.') {
                throw e;
              }
              pinDimensionsRes.title =
                'Pin dimensions are not available because the pin is not owned by the account, please use Pin Id';
            }

            return {
              pin_id: datum.pin_id,
              ...datum.metrics,
              ...pinDimensionsRes,
            };
          })
        );

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: PinterestV5Account) {
    const adAccounts = account.adAccounts || [];

    const configs = adAccounts.map(a => ({
      account_id: a.id,
      pins_sort_by: '',
      video_pins_sort_by: '',
      from_claimed_content: '',
      pin_format_type: '',
      app_types: '',
    }));

    const tasks: Dictionary<Omit<PinterestV5AnalyticsReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private adAccountName(adAccount: PinterestV5SubAccount) {
    return adAccount.name;
  }
}
