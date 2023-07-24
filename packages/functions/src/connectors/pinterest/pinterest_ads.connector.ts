import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {PinterestAccount, PinterestOAuthProvider} from './pinterest.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {Request} from 'express';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {BadRequestError, ServerError, TooManyRequestsError} from '../../utils/errors/errors';
import {Token} from 'simple-oauth2';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {
  pinterestAdsAnalyticsActions,
  pinterestAdsAnalyticsCurrencyFields,
  pinterestAdsAnalyticsDimensions,
  pinterestAdsAnalyticsFields,
  pinterestAdsAnalyticsKeys,
  pinterestAdsAnalyticsLevel,
  pinterestAdsAttributionWindows,
  pinterestAdsConversionTimeOptions,
  pinterestAdsDateFields,
  pinterestAdsKeys,
  pinterestAdsMicroCurrencyFields,
  pinterestAdsToDeleteFields,
} from './pinterest.config';
import * as url from 'url';
import {ShopifyAccount} from '../shopify/shopify.oauth';
import fetch from 'node-fetch';
import {toShortISO} from '../../../../shared/utils/date/date';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {accountsService} from '../../services';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';

export type PinterestAdsType =
  | 'analytics_advertiser'
  | 'analytics_campaigns'
  | 'analytics_adgroups'
  | 'analytics'
  | 'campaigns'
  | 'ad_groups'
  | 'ads';
export const pinterestAdsAccountReportTypes: PinterestAdsType[] = ['campaigns', 'ad_groups', 'ads'];
export const pinterestAdsAttributionReportTypes: PinterestAdsType[] = [
  'analytics_advertiser',
  'analytics_campaigns',
  'analytics_adgroups',
  'analytics',
]; // analytics tables only

export interface PinterestAdsReportDataConfig extends ReportDataConfig {
  type: PinterestAdsType;
  advertiser_id: string;
  attributions?: string;
  conversion_report_time?: string;
  page?: any;
}

export interface PinterestAdsSubAccount {
  id: string;
  name: string;
  currency: string;
}

export class PinterestAdsConnector extends DataConnector<
  PinterestAccount,
  PinterestOAuthProvider,
  PinterestAdsReportDataConfig
> {
  title = 'Pinterest Ads';

  configMainKey = 'advertiser_id';
  dateColumn = 'DATE';

  dateRangeInvariant = new Set<PinterestAdsType>(['campaigns', 'ad_groups', 'ads']);
  dateRangeSensitive = {
    analytics_advertiser: 185, // date range must be less than 186 days
    analytics_campaigns: 185,
    analytics_adgroups: 185,
    analytics: 185,
  };

  tablesPriority = ['analytics_advertiser', 'analytics_campaigns', 'analytics_adgroups', 'analytics'];

  tablesJoin = {
    analytics_campaigns: {
      campaigns: {
        isUnique: true,
        keys: ['CAMPAIGN_ID'],
      },
    },
    analytics_adgroups: {
      ad_groups: {
        isUnique: true,
        keys: ['AD_GROUP_ID'],
        extra: {
          campaigns: {
            isUnique: true,
            keys: ['CAMPAIGN_ID'],
          },
        },
      },
    },
    analytics: {
      ads: {
        isUnique: true,
        keys: ['PIN_PROMOTION_ID'],
        extra: {
          ad_groups: {
            isUnique: true,
            keys: ['AD_GROUP_ID'],
            extra: {
              campaigns: {
                isUnique: true,
                keys: ['CAMPAIGN_ID'],
              },
            },
          },
        },
      },
    },
    ads: {
      ad_groups: {
        isUnique: true,
        keys: ['AD_GROUP_ID'],
        extra: {
          campaigns: {
            isUnique: true,
            keys: ['CAMPAIGN_ID'],
          },
        },
      },
      campaigns: {
        isUnique: true,
        keys: ['CAMPAIGN_ID'],
      },
    },
    ad_groups: {
      campaigns: {
        isUnique: true,
        keys: ['CAMPAIGN_ID'],
      },
    },
  };

  googleAnalyticsConfig = {
    // removed ad level fields, ad level reporting is not reliable #2690
    date: [this.dateColumn],
    campaign: ['campaign_name'],
    adContent: ['ad_group_name'],
    adCost: ['SPEND_IN_MICRO_DOLLAR'],
    adClicks: ['CLICKTHROUGHS'],
    impressions: ['IMPRESSIONS'],
  };

  dataStudioConfig = {
    appsScriptId: '1aKJ39L9SobAI-TTURbnfX7mj5_eSBUC3HJMRCaeJTUMw65rQ-rfoSdsi',
    deploymentId: 'AKfycbyXwkZCuW8YOjNrOJaPs1kQ6Xx8j3Baur08VbumE7pcHxt92AkaZZGvAu56z04K2uSi',
    templateId: 'ca1907b3-79af-4a81-8e19-ce1ef43a82b6',
  };

  reportTypes: PinterestAdsType[] = pinterestAdsAccountReportTypes.concat(pinterestAdsAttributionReportTypes);

  constructor() {
    super('pinterest_ads', new PinterestOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    // add "cost per action" formulas
    pinterestAdsAnalyticsActions.forEach(f => {
      schema.push({
        name: `${f}_COST_PER_ACTION`,
        tables: pinterestAdsAttributionReportTypes,
        label: 'Cost per ' + readableName(f),
        description: 'Cost per ' + readableName(f),
        dataType: 'NUMBER',
        formula: `SUM(SPEND_IN_MICRO_DOLLAR)/SUM(TOTAL_${f})`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'CURRENCY',
          semanticType: 'CURRENCY_USD',
        },
      });
    });

    // add "ROAS" formulas
    pinterestAdsAnalyticsActions.forEach(f => {
      schema.push({
        name: `${f}_ROAS`,
        tables: pinterestAdsAttributionReportTypes,
        label: `${readableName(f)} ROAS`,
        description: `The Total ${readableName(f)} ROAS, determined by Total ${readableName(
          f
        )} Value divided by Spend.`,
        dataType: 'NUMBER',
        formula: `SUM(TOTAL_${f}_VALUE_IN_MICRO_DOLLAR)/SUM(SPEND_IN_MICRO_DOLLAR)`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    });

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: PinterestAdsSubAccount[] = (req as any).accountSnapshot.get('advertisers') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('You seem to not have access to one or more of these pinterest ads advertisers');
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

  async accounts(token: Token): Promise<PinterestAdsSubAccount[]> {
    // https://developers.pinterest.com/docs/api/v5/#operation/ad_accounts/list
    const adAccounts = await this.provider.requestSync('ad_accounts', token, {
      page_size: 250,
    });

    return adAccounts.map((account: any) => {
      return {
        id: account.id,
        name: account.name,
        currency: account.currency,
      };
    });
  }

  getConfigName(account: PinterestAccount, config: any) {
    const accounts = account.advertisers || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: PinterestAccount): Promise<ConfigItem[]> {
    const adAccounts = await this.accounts(account.token);

    await accountsService.update(this.provider.id(account), {advertisers: adAccounts});

    const windows = this.buildAttributionWindows();
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Advertisers',
        helpText: 'Select the advertiser you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'attributions',
        displayName: 'Conversion window (days after click / days after engage / days after view)',
        helpText: 'Select the conversion window to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'conversion_report_time',
        displayName: 'Conversion date for daily reporting',
        helpText: 'Select report conversion report time by',
        integrations: {
          ga: false,
        },
        options: Object.entries(pinterestAdsConversionTimeOptions).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  buildAttributionWindows() {
    const windows: Dictionary<string> = {};
    pinterestAdsAttributionWindows.forEach(att =>
      pinterestAdsAttributionWindows.forEach(att1 =>
        pinterestAdsAttributionWindows.forEach(att2 => {
          if (Number(att) >= Number(att1) && Number(att1) >= Number(att2)) {
            const attribution = [att, att1, att2].join('/');
            windows[attribution] = attribution;
          }
        })
      )
    );

    return {
      '': 'Default (30/30/30)',
      ...windows,
    };
  }

  async asyncReportStatus(account: ShopifyAccount, dateRange: DateRange, config: any, reportInfo: any) {
    let req: DataResponse;
    try {
      // https://developers.pinterest.com/docs/api/v5/#operation/analytics/get_report
      req = await this.provider.request(`ad_accounts/${config.advertiser_id}/reports`, account.token, {
        token: reportInfo,
      });
    } catch (error) {
      console.error(error);
      if (error instanceof TooManyRequestsError) {
        return false;
      }
      throw error;
    }

    const reportStatus = req.data;
    console.log('reportStatus', reportStatus);

    switch (reportStatus.report_status) {
      case 'FINISHED':
        return reportStatus;
      case 'IN_PROGRESS':
        return false;
      case 'FAILED':
      case 'DOES_NOT_EXIST':
      case 'EXPIRED':
      case 'CANCELLED':
        throw new Error(`report status - ${reportStatus.report_status}`);
      default:
        throw new ServerError(`Explore report status - ${JSON.stringify(reportStatus.report_status)}`);
    }
  }

  async asyncReportData(
    account: PinterestAccount,
    dateRange: DateRange,
    config: PinterestAdsReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    const res = await fetch(reportStatus.url);
    const text = await res.text();
    const content = JSON.parse(text.replace(/_ID": ?(\d+)/g, '_ID":"$1"'));
    console.info('done downloading', content);

    let report = [{DATE: toShortISO(dateRange.start)}, {DATE: toShortISO(dateRange.end)}]; // padding, because of live requests limit of 186 days

    if (Object.keys(content).length === 0) {
      // done no data
      return new DataResponse(report);
    }

    const currencyFields = subsetFields(pinterestAdsAnalyticsCurrencyFields, config.fields);
    report = report.concat(
      this.buildData(
        Object.values(content).reduce((a: any[], b) => a.concat(b), []),
        currencyFields
      )
    );

    return new DataResponse(report, []);
  }

  buildData(data: any[], currencyFields: string[]): any[] {
    return data.map(datum => {
      // fix micro currency
      currencyFields.forEach(f => {
        if (datum[f]) {
          datum[f] = datum[f] / 1000000;
        }
      });

      delete datum.ADVERTISER_ID; // must delete because it a duplicate column for the cmk advertiser_id (not case sensitive)

      return datum;
    });
  }

  async reportData(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsReportDataConfig) {
    let req: DataResponse, res: any[] | any;

    switch (config.type) {
      case 'campaigns':
      case 'ad_groups':
      case 'ads':
        // https://developers.pinterest.com/docs/api/v5/#operation/campaigns/list
        req = await this.provider.request(`ad_accounts/${config.advertiser_id}/${config.type}`, account.token, {
          page_size: 250,
          ...config.page,
        });

        res = req.data.items.map((datum: any) => {
          datum[pinterestAdsKeys[config.type] as string] = datum.id;

          // build data
          (pinterestAdsDateFields[config.type] as string[]).forEach(f => {
            datum[f] = datum[f] ? new Date(datum[f] * 1000) : null;
          });
          (pinterestAdsMicroCurrencyFields[config.type] as string[]).forEach(f => {
            datum[f] = datum[f] ? datum[f] / 1000000 : null;
          });
          (pinterestAdsToDeleteFields[config.type] as string[]).forEach(f => {
            delete datum[f];
          });

          // fix keys for join
          const fixedKeys: any = {};
          Object.keys(pinterestAdsAnalyticsKeys).forEach(key => {
            fixedKeys[pinterestAdsAnalyticsKeys[key]] = datum[key] ? datum[key] : null;
            delete datum[key];
          });

          // preserve legacy key names (v5 -> v4) for all
          datum.advertiser_id = datum.ad_account_id;
          delete datum.ad_account_id;

          // preserve legacy key names (v5 -> v4)
          if (config.type === 'campaigns') {
            datum.campaign_budget_optimization_enabled = datum.is_campaign_budget_optimization;
            delete datum.is_campaign_budget_optimization;

            datum.flexible_daily_budgets_enabled = datum.is_flexible_daily_budgets;
            delete datum.is_flexible_daily_budgets;
          }

          return {...fixedKeys, [config.type.slice(0, -1)]: datum};
        });

        // UTMs
        if (config.type === 'ads') {
          res.forEach((datum: any) => {
            const utm: any = {};
            if (datum.ad.destination_url?.indexOf('utm_source') > -1) {
              const params = new url.URLSearchParams(url.parse(datum.ad.destination_url).query || undefined);
              utm.source = params.get('utm_source');
              utm.medium = params.get('utm_medium');
              utm.campaign = params.get('utm_campaign');
              utm.content = params.get('utm_content');
              utm.term = params.get('utm_term');
            }
            datum.utm = utm;
          });
        }

        return new DataResponse(res, req.extras);
      case 'analytics_advertiser':
      case 'analytics_campaigns':
      case 'analytics_adgroups':
      case 'analytics':
        const fields = subsetFields(
          pinterestAdsAnalyticsDimensions[config.type]
            .concat(pinterestAdsAnalyticsFields)
            .concat(pinterestAdsAnalyticsCurrencyFields),
          config.fields
        );

        let granularity = 'DAY';
        if (config.fields) {
          granularity = !config.fields.includes(this.dateColumn) ? 'TOTAL' : 'DAY';
        }

        // extract windows
        const [click, engage, view] = config.attributions ? config.attributions.split('/') : ['30', '30', '30'];

        const body: Dictionary = {
          granularity,
          level: pinterestAdsAnalyticsLevel[config.type],
          click_window_days: Number(click),
          engagement_window_days: Number(engage),
          view_window_days: Number(view),
          conversion_report_time: config.conversion_report_time ? config.conversion_report_time : 'TIME_OF_AD_ACTION',
          start_date: toShortISO(dateRange.start),
          end_date: toShortISO(dateRange.end),
          columns: fields,
        };

        // https://developers.pinterest.com/docs/api/v5/#operation/analytics/create_report
        const asyncReq = await this.provider.asyncRequest(
          `ad_accounts/${config.advertiser_id}/reports`,
          account.token,
          body
        );

        return new AsyncDataResponse(asyncReq);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: PinterestAccount) {
    const adAccounts = account.advertisers || [];

    const configs = adAccounts.map(a => ({advertiser_id: a.id}));
    const attributionsConfigs = adAccounts.map(a => ({
      advertiser_id: a.id,
      attributions: '',
      conversion_report_time: '',
    }));

    const tasks: Dictionary<Omit<PinterestAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    pinterestAdsAccountReportTypes.forEach(t => (tasks[t] = configs));
    pinterestAdsAttributionReportTypes.forEach(t => (tasks[t] = attributionsConfigs));

    return tasks;
  }

  async formatReportData(data: Dictionary[], account?: PinterestAccount, config?: any) {
    if (account && config && config.fields.includes('currency')) {
      const allAccounts: PinterestAdsSubAccount[] = account.advertisers || [];

      const currencies: Dictionary = {};
      allAccounts.map(a => (currencies[a.id] = a.currency));

      data.forEach(datum => (datum['currency'] = currencies[datum[this.configMainKey]]));
    }

    return data;
  }

  private adAccountName(adAccount: PinterestAdsSubAccount) {
    return adAccount.name;
  }
}
