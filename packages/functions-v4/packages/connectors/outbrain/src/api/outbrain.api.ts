import fetch from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {OutbrainAccount, OutbrainSubAccount} from '../outbrain.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {OutbrainCampaignsReportConfig} from '../connectors/outbrain/reports/_base.report';

export class OutbrainAPIClient {
  apiUrl = 'https://api.outbrain.com/amplify/v0.1/';

  constructor(private account: OutbrainAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path: string, otherParams = {}) {
    const reqUrl = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;
    console.log('reqUrl', this.account.token.access_token),
      console.info('requesting Outbrain', reqUrl, this.account.token.access_token, otherParams);
    const res = await fetch(reqUrl, {
      headers: {
        'OB-TOKEN-V1': this.account.token.access_token,
      },
    });
    const json = await res.json();
    if (!res.ok) {
      console.error(json);
      if (res.status === 429) {
        // Number of Reports requests for Marketer exceeded rate limit - 10 report requests per minute
        throw new httpErrors.TooManyRequests(
          json.message + " Please wait 1 minute and retry. If it didn't help please backfill this date range"
        );
      }
      if ('errorMessage' in json) {
        if (json.errorMessage === 'Unauthorized') {
          throw new httpErrors.Unauthorized(json.moreInfo);
        }
        throw new Error(json.errorMessage + ' - ' + json.moreInfo);
      }
      throw new Error(JSON.stringify(json));
    }
    // pagination
    const extras: any[] = [];
    // const nextOffset = otherParams.offset + otherParams.limit;
    // switch (type) {
    //   case 'report':
    //     if (json.campaignResults.find((e: any) => e.totalResults > nextOffset)) {
    //       console.info('in pagination');
    //       extras.push(new PaginationComplexResponse(nextOffset));
    //     }
    //     break;
    //   case 'report_content':
    //     if (json.totalResults > nextOffset) {
    //       console.info('in pagination');
    //       extras.push(new PaginationComplexResponse(nextOffset));
    //     }
    //     break;
    //   case 'campaigns':
    //     if (json.totalCount > nextOffset) {
    //       console.info('in pagination');
    //       extras.push(new PaginationComplexResponse(nextOffset));
    //     }
    // }
    //fs.writeFileSync('./src/connectors/outbrain/reports/tests-assets/performance_content.json', JSON.stringify(json));
    return new DataResponse(json, extras);
  }

  async marketers(): Promise<OutbrainSubAccount[]> {
    const req = await this.request('marketers');
    const marketers = req.data.marketers;

    return await Promise.all(
      marketers
        .filter((marketer: any) => marketer.enabled)
        .map(async (marketer: any) => {
          // Build custom conversions for account
          const customConversionsArray = (await this.request(`marketers/${marketer.id}/conversionEvents`)).data
            .conversionEvents;
          const customConversions = (customConversionsArray || []).map((c: any) => c.name);

          return {
            id: marketer.id,
            name: marketer.name,
            custom: customConversions,
          };
        })
    );
  }

  buildParams(dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    return {
      from: start,
      to: end,
      limit: 500,
      includeConversionDetails: true, // #2240
      conversionsByClickDate: Boolean(config.conversion_type), // #2857
      offset: config.page || 0,
    };
  }

  async campaigns(marketerId: string, page?: number) {
    const req = await this.request(`marketers/${marketerId}/campaigns`, {page, limit: 50});
    return new DataResponse(req.data.campaigns, req.extras);
  }

  private async performances(
    dateRange: DateRange,
    config: OutbrainCampaignsReportConfig,
    endpoint: string,
    additionalParams = {}
  ) {
    const otherParams = this.buildParams(dateRange, config);
    const params: any = {...otherParams, ...additionalParams};

    const req = await this.request(`reports/marketers/${config.marketer_id}/campaigns/${endpoint}`, params);

    return new DataResponse(req.data, req.extras);
  }

  async performance(
    dateRange: DateRange,
    config: OutbrainCampaignsReportConfig,
    endpoint: string,
    additionalParams = {}
  ) {
    return this.performances(dateRange, config, endpoint, additionalParams);
  }

  async performanceContent(dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const otherParams = this.buildParams(dateRange, config);

    return this.request(`reports/marketers/${config.marketer_id}/promotedContent`, otherParams);
  }

  // async performance(dateRange: DateRange, config:OutbrainCampaignsReportConfig) {
  //   return this.performances(dateRange, config,'periodic', {breakdown: 'daily'});
  // }

  // async performance_publishers(dateRange: DateRange, config:OutbrainCampaignsReportConfig) {
  //   return this.performances(dateRange, config, 'publishers');
  // }

  // async performance_platforms(dateRange: DateRange, config:OutbrainCampaignsReportConfig) {
  //   return this.performances(dateRange, config, 'platforms');
  // }
  //
  // async performance_geo(dateRange: DateRange, config:OutbrainCampaignsReportConfig) {
  //   return this.performances(dateRange, config, 'geo', {breakdown: 'region'});
  // }
}
