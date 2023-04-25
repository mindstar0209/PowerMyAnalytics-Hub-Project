import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {OutbrainAccount, OutbrainOAuthProvider} from './outbrain.oauth';
import * as url from 'url';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {accountsService} from '../../services';
import {readableName, validDBName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {outbrainConversionTypeOptions, outbrainCustomMetrics, outbrainFormulas} from './outbrain.config';
import {Request} from 'express';
import {BadRequestError} from '../../utils/errors/errors';
import {ProviderAccountDocument} from '../base/account.document';

const moment = require('moment-timezone');

export type OutbrainType =
  | 'campaigns'
  | 'performance'
  | 'performance_publishers'
  | 'performance_platforms'
  | 'performance_geo'
  | 'performance_content';

const outbrainPerformanceTypes: OutbrainType[] = [
  'performance',
  'performance_publishers',
  'performance_platforms',
  'performance_geo',
  'performance_content',
];
const outbrainDimensionsTypes: OutbrainType[] = ['campaigns'];

export interface OutbrainReportDataConfig extends ReportDataConfig {
  type: OutbrainType;
  marketer_id: string;
  page?: number;
  conversion_type?: string;
}

export interface OutbrainSubAccount {
  id: string;
  name: string;
  custom: string[]; // custom conversions
}

export class OutbrainConnector extends DataConnector<OutbrainAccount, OutbrainOAuthProvider, OutbrainReportDataConfig> {
  configMainKey = 'marketer_id';

  isCurrencySupported = true;

  firstCronDays = 365;

  tablesPriority = ['performance'];
  dontFetch = new Set<OutbrainType>([
    'performance_publishers',
    'performance_platforms',
    'performance_geo',
    'performance_content',
  ]); // no daily data
  dateRangeInvariant = new Set<OutbrainType>(['campaigns']);

  tablesJoin = {
    performance: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    performance_publishers: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    performance_platforms: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    performance_geo: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    performance_content: {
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
    adContent: ['utm_content'],
    keyword: ['utm_term'],
    adDestinationUrl: ['destination_url'],
    adCost: ['spend'],
    adClicks: ['clicks'],
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    appsScriptId: '1AclEBFMKElRCkPsIkJkrJ3sFMS8nrmEWvq13ITv5VwpboH0Ny_xiSg6y',
    deploymentId: 'AKfycbzdiZ9R5_0ePBia2qJpiZck65KzSyNOQ6w3N91mqEMvmFEa4zkH8B-e57naQXELVnKS',
    templateId: '7066484c-5910-4394-832e-0fba7fb32662',
  };

  reportTypes: OutbrainType[] = outbrainPerformanceTypes.concat(outbrainDimensionsTypes);

  constructor() {
    super('outbrain', new OutbrainOAuthProvider());
    this.init();
  }

  formulas(prefix: string): SchemaItem[] {
    const currencySemantics: any = {
      conceptType: 'METRIC',
      semanticGroup: 'CURRENCY',
      semanticType: 'CURRENCY_USD',
    };
    const percentSemantics = {
      conceptType: 'METRIC',
      semanticGroup: 'NUMERIC',
      semanticType: 'PERCENT',
    };

    const validDBPrefix = validDBName(prefix);

    return [
      {
        name: `conversionRate${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `Conversion Rate${prefix}`,
        description: `The average rate of conversions${prefix} from clicks per click.`,
        dataType: 'NUMBER',
        formula: `SUM(conversions${validDBPrefix})/SUM(clicks)`,
        semantics: percentSemantics,
      },
      {
        name: `viewConversionRate${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `View Conversion Rate${prefix}`,
        description: `The average rate of view-through conversions${prefix} per viewable impression..`,
        dataType: 'NUMBER',
        formula: `SUM(viewConversions${validDBPrefix})/SUM(clicks)`,
        semantics: percentSemantics,
      },
      {
        name: `averageValue${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `Average Value${prefix}`,
        description: `The average amount of money reported for conversions${prefix} from clicks.`,
        dataType: 'NUMBER',
        formula: `SUM(sumValue${validDBPrefix})/SUM(conversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `viewAverageValue${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `View Average Value${prefix}`,
        description: `The average amount of money reported for view-through conversions${prefix}.`,
        dataType: 'NUMBER',
        formula: `SUM(viewSumValue${validDBPrefix})/SUM(viewConversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `totalAverageValue${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `Total Average Value${prefix}`,
        description: `The average amount of money reported for all conversions${prefix}.`,
        dataType: 'NUMBER',
        formula: `SUM(totalSumValue${validDBPrefix})/SUM(totalConversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `cpa${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `CPA${prefix}`,
        description: `The average CPA (Cost Per Acquisition) calculated for conversions${prefix} from clicks.`,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(conversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `totalCpa${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `Total CPA${prefix}`,
        description: `The average CPA (Cost Per Acquisition) calculated for all conversions${prefix}.`,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(totalConversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `roas${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `ROAS${prefix}`,
        description: `The ROAS${prefix}, determined by Sum Value${prefix} divided by Spend.`,
        dataType: 'NUMBER',
        formula: `SUM(sumValue${validDBPrefix})/SUM(spend)`,
        semantics: currencySemantics,
      },
      {
        name: `total_roas${validDBPrefix}`,
        tables: outbrainPerformanceTypes,
        label: `Total ROAS${prefix}`,
        description: `The Total ROAS${prefix}, determined by Total Sum Value${prefix} divided by Spend.`,
        dataType: 'NUMBER',
        formula: `SUM(totalSumValue${validDBPrefix})/SUM(spend)`,
        semantics: currencySemantics,
      },
    ];
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    let schema = await super.schema(req, forceAdmin);

    // Add native formulas
    schema = schema.concat(this.formulas(''));

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: OutbrainSubAccount[] = (req as any).accountSnapshot.get('marketers') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these outbrain marketers');
      }

      const customSet = new Set();

      accounts.forEach((account: OutbrainSubAccount) => {
        if (account.custom) {
          account.custom.forEach(convName => {
            if (!customSet.has(convName)) {
              // prevent duplicate custom metrics, the same custom names could be in multiple accounts
              customSet.add(convName);

              const convDBName = validDBName(convName);

              // add custom metrics
              outbrainCustomMetrics.forEach(key => {
                schema.push({
                  name: `${key}_${convDBName}`,
                  tables: outbrainPerformanceTypes,
                  label: `${readableName(key)} ${convName}`,
                  description: `${readableName(key)} ${convName}`,
                  dataType: 'NUMBER',
                  dependencies: ['custom'],
                  semantics: {
                    conceptType: 'METRIC',
                    semanticGroup: 'NUMERIC',
                    semanticType: 'NUMBER',
                  },
                });
              });

              // add custom formulas
              schema = schema.concat(this.formulas(` ${convName}`));
            }
          });
        }
      });
    }

    this.fixSchemaCurrency(schema, req);

    return schema;
  }

  async marketers(token: Token): Promise<OutbrainSubAccount[]> {
    const req = await this.provider.request('marketers', token, 'marketers');
    const marketers = req.data.marketers;

    return await Promise.all(
      marketers
        .filter((marketer: any) => marketer.enabled)
        .map(async (marketer: any) => {
          // Build custom conversions for account
          const customConversionsArray = (
            await this.provider.request(`marketers/${marketer.id}/conversionEvents`, token, 'customConversions')
          ).data.conversionEvents;
          const customConversions = (customConversionsArray || []).map((c: any) => c.name);

          return {
            id: marketer.id,
            name: marketer.name,
            custom: customConversions,
          };
        })
    );
  }

  getConfigName(account: OutbrainAccount, config: any) {
    const accounts = account.marketers || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: OutbrainAccount): Promise<ConfigItem[]> {
    const marketers: OutbrainSubAccount[] = await this.marketers(account.token);
    await accountsService.update(this.provider.id(account), {marketers});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Marketers',
        helpText: 'Select the marketer you want to report on',
        options: marketers.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'conversion_type',
        displayName: 'Report conversion metrics by',
        helpText: 'Select report conversion metrics by',
        integrations: {
          ga: false,
        },
        options: Object.entries(outbrainConversionTypeOptions).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  buildConversionMetricsByCampaigns(res: any[]) {
    res.forEach(campaign => {
      this.buildConversionMetrics(campaign.results);
    });
  }

  buildConversionMetrics(res: any[]) {
    res.forEach(datum => {
      if (datum.metrics.conversionMetrics) {
        // when no conversion there is no conversionMetrics entry
        const custom: Dictionary = {};

        datum.metrics.conversionMetrics.forEach((conv: any) => {
          const convDBName = validDBName(conv.name);

          outbrainCustomMetrics.forEach(key => {
            const value = conv[key];
            if (value !== 0) {
              // in custom store only valuable data
              custom[`${key}_${convDBName}`] = value;
            }
          });
        });

        datum.metrics.custom = JSON.stringify(custom);
        delete datum.metrics.conversionMetrics;
      }
    });
  }

  buildData(res: any[], type: string, startDate: string) {
    // build data
    let report: any[] = [];
    switch (type) {
      case 'performance':
        this.buildConversionMetricsByCampaigns(res);

        report = res
          .map(campaign => {
            return campaign.results.map((datum: any) => {
              return {
                date: datum.metadata.id,
                campaign_id: campaign.campaignId,
                ...datum.metrics,
              };
            });
          })
          .reduce((a: any, b: any) => a.concat(b), []);
        break;
      case 'performance_publishers':
        this.buildConversionMetricsByCampaigns(res);

        report = res
          .map(campaign => {
            return campaign.results.map((datum: any) => {
              return {
                date: startDate,
                publisher: datum.metadata,
                campaign_id: campaign.campaignId,
                ...datum.metrics,
              };
            });
          })
          .reduce((a: any, b: any) => a.concat(b), []);
        break;
      case 'performance_platforms':
        this.buildConversionMetricsByCampaigns(res);

        report = res
          .map(campaign => {
            return campaign.results.map((datum: any) => {
              return {
                date: startDate,
                platform: datum.metadata.platform,
                campaign_id: campaign.campaignId,
                ...datum.metrics,
              };
            });
          })
          .reduce((a: any, b: any) => a.concat(b), []);
        break;
      case 'performance_geo':
        this.buildConversionMetricsByCampaigns(res);

        report = res
          .map(campaign => {
            return campaign.results.map((datum: any) => {
              return {
                date: startDate,
                region_code: datum.metadata.code,
                region_name: datum.metadata.name,
                country_code: datum.metadata.countryCode,
                country_name: datum.metadata.countryName,
                campaign_id: campaign.campaignId,
                ...datum.metrics,
              };
            });
          })
          .reduce((a: any, b: any) => a.concat(b), []);
        break;
      case 'performance_content':
        this.buildConversionMetrics(res);

        report = res
          .map((datum: any) => {
            const promoted_link_cachedImageUrl = datum.metadata.imageMetadata.requestedImageUrl;
            delete datum.metadata.imageMetadata;

            return {
              date: startDate,
              promoted_link: datum.metadata,
              campaign_id: datum.metadata.campaignId,
              promoted_link_text: datum.metadata.title,
              promoted_link_cachedImageUrl,
              ...datum.metrics,
            };
          })
          .reduce((a: any, b: any) => a.concat(b), []);
        break;
    }

    // remove formula fields from results
    report.forEach(datum => {
      outbrainFormulas.forEach(f => {
        delete datum[f];
      });
    });

    return report;
  }

  async reportData(
    account: OutbrainAccount,
    dateRange: DateRange,
    config: OutbrainReportDataConfig
  ): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams: any = {
      from: start,
      to: end,
      limit: 500,
      includeConversionDetails: true, // #2240
      conversionsByClickDate: Boolean(config.conversion_type), // #2857
      offset: config.page || 0,
    };

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(`marketers/${config.marketer_id}/campaigns`, account.token, 'campaigns', {
          limit: 50,
          offset: config.page || 0,
        });
        res = req.data;

        report = res.campaigns.map((datum: any) => {
          const utm: any = {};
          const destination_url = datum.suffixTrackingCode ? datum.suffixTrackingCode : null;
          // destinationUrl not always contains utm data. utm_source is required
          if (destination_url && destination_url.indexOf('utm_source') > -1) {
            const params = new url.URLSearchParams(
              url.parse('https://powermyanalytics.com/?' + destination_url).query || undefined
            ); // pma prefix is a hack because prefixTrackingCode is not working, full destination URLs are in the Promotion Link level.
            utm.source = params.get('utm_source');
            utm.medium = params.get('utm_medium');
            utm.campaign = params.get('utm_campaign');
            utm.content = params.get('utm_content');
            utm.term = params.get('utm_term');
          }

          return {
            campaign_id: datum.id,
            campaign_name: datum.name,
            created_at: datum.creationTime,
            updated_at: datum.lastModified,

            currency: datum.currency,
            budget: datum.budget.amount,
            content_type: datum.contentType,
            status: datum.liveStatus.campaignOnAir,
            objective: datum.objective,

            cpc: datum.cpc,
            startDate: datum.budget.startDate,
            endDate: datum.budget.endDate,
            budget_type: datum.budget.type,

            destination_url,
            utm,
          };
        });

        return new DataResponse(report, req.extras);
      case 'performance':
      case 'performance_publishers':
      case 'performance_platforms':
      case 'performance_geo':
        let endpoint;

        switch (config.type) {
          case 'performance':
            endpoint = 'periodic';
            otherParams.breakdown = 'daily';
            break;
          case 'performance_publishers':
            endpoint = 'publishers';
            break;
          case 'performance_platforms':
            endpoint = 'platforms';
            break;
          case 'performance_geo':
            endpoint = 'geo';
            otherParams.breakdown = 'region';
        }

        // because of rate limit, prevent live request for today and yesterday (break the report because of ~14 components)
        const diff = Boolean(moment(new Date()).diff(moment(new Date(dateRange.start)), 'hours') + 1 < 48);
        if (config.fields && config.type === 'performance' && diff) {
          return new DataResponse([]);
        }

        req = await this.provider.request(
          `reports/marketers/${config.marketer_id}/campaigns/${endpoint}`,
          account.token,
          'report',
          otherParams
        );
        res = req.data;

        // because of rate limit, if empty array result of 'performance' -> update DB with null rows
        if (!config.fields && config.type === 'performance' && res.campaignResults.length === 0) {
          const dates = splitDateRange(dateRange, 1).map(d => d.start);
          report = dates.map(date => ({date}));
          return new DataResponse(report, req.extras);
        }

        report = this.buildData(res.campaignResults, config.type, start);
        return new DataResponse(report, req.extras);
      // https://amplifyv01.docs.apiary.io/#reference/performance-reporting/promoted-content/retrieve-promoted-content-links-performance-statistics-for-a-marketer
      case 'performance_content':
        req = await this.provider.request(
          `reports/marketers/${config.marketer_id}/promotedContent`,
          account.token,
          'report_content',
          otherParams
        );
        res = req.data;

        report = this.buildData(res.results, config.type, start);
        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  async formatReportData(data: Dictionary[], account?: ProviderAccountDocument, config?: any) {
    // Expand custom conversions fields
    return data.map(datum => {
      if (datum.custom) {
        const expanded: any = JSON.parse(datum.custom);

        return {...datum, ...expanded};
      }

      return datum;
    });
  }

  queries(account: OutbrainAccount) {
    const marketers = account.marketers || [];

    const configs = marketers.map(a => ({marketer_id: a.id}));
    const performanceConfigs = marketers.map(a => ({marketer_id: a.id, conversion_type: ''}));

    const tasks: Dictionary<Omit<OutbrainReportDataConfig, keyof ReportDataConfig>[]> = {};
    outbrainDimensionsTypes.forEach(t => (tasks[t] = configs));
    outbrainPerformanceTypes.forEach(t => (tasks[t] = performanceConfigs));

    return tasks;
  }

  private adAccountName(adAccount: OutbrainSubAccount) {
    return adAccount.name;
  }
}
