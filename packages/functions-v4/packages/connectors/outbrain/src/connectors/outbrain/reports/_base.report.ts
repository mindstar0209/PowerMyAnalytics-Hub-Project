import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {OutbrainAccount} from '../../../outbrain.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {validDBName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {outbrainCustomMetrics} from '../constants';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAuth} from '../../../auth/outbrain.auth';

export interface OutbrainCampaignsReportConfig extends ReportDataConfig {
  marketer_id: string;
  page?: number;
  conversion_type?: string;
}

export abstract class _baseReport extends ConnectorReport<OutbrainAccount, OutbrainCampaignsReportConfig> {
  abstract params: any;
  abstract endpoint: string;

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const client = OutbrainAuth.getClient(account);
    return await client.performance(dateRange, config, this.endpoint, this.params);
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

  buildConversionMetricsByCampaigns(res: any[]) {
    res.forEach(campaign => {
      this.buildConversionMetrics(campaign.results);
    });
  }

  queries(account: OutbrainAccount) {
    const marketers = account.marketers || [];
    return marketers.map(a => ({marketer_id: a.id}));
  }

  //     case 'performance_publishers':
  //       this.buildConversionMetricsByCampaigns(res);
  //
  //       report = res
  //         .map(campaign => {
  //           return campaign.results.map((datum: any) => {
  //             return {
  //               date: startDate,
  //               publisher: datum.metadata,
  //               campaign_id: campaign.campaignId,
  //               ...datum.metrics,
  //             };
  //           });
  //         })
  //         .reduce((a: any, b: any) => a.concat(b), []);
  //       break;
  //     case 'performance_platforms':
  //       this.buildConversionMetricsByCampaigns(res);
  //
  //       report = res
  //         .map(campaign => {
  //           return campaign.results.map((datum: any) => {
  //             return {
  //               date: startDate,
  //               platform: datum.metadata.platform,
  //               campaign_id: campaign.campaignId,
  //               ...datum.metrics,
  //             };
  //           });
  //         })
  //         .reduce((a: any, b: any) => a.concat(b), []);
  //       break;
  //     case 'performance_geo':
  //       this.buildConversionMetricsByCampaigns(res);
  //
  //       report = res
  //         .map(campaign => {
  //           return campaign.results.map((datum: any) => {
  //             return {
  //               date: startDate,
  //               region_code: datum.metadata.code,
  //               region_name: datum.metadata.name,
  //               country_code: datum.metadata.countryCode,
  //               country_name: datum.metadata.countryName,
  //               campaign_id: campaign.campaignId,
  //               ...datum.metrics,
  //             };
  //           });
  //         })
  //         .reduce((a: any, b: any) => a.concat(b), []);
  //       break;
  //     case 'performance_content':
  //       this.buildConversionMetrics(res);
  //
  //       report = res
  //         .map((datum: any) => {
  //           delete datum.metadata.imageMetadata;
  //           return {
  //             date: startDate,
  //             promoted_link: datum.metadata,
  //             campaign_id: datum.metadata.campaignId,
  //             ...datum.metrics,
  //           };
  //         })
  //         .reduce((a: any, b: any) => a.concat(b), []);
  //       break;
  //   }
  //
  //   // remove formula fields from results
  //   report.forEach(datum => {
  //     outbrainFormulas.forEach(f => {
  //       delete datum[f];
  //     });
  //   });
  //
  //   return report;
  // }
}
