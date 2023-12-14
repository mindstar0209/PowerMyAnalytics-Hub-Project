import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {OutbrainAccount, OutbrainSubAccount} from '../outbrain.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {OutbrainReportDataConfig} from '../connectors/outbrain/reports/_base.report';

export class OutbrainAPIClient {
  apiUrl = 'https://api.outbrain.com/amplify/v0.1/';

  constructor(private account: OutbrainAccount) {}

  async request(path: string, otherParams: any = {}) {
    const reqUrl = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;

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
    const extras = [];
    const nextOffset = otherParams.offset + otherParams.limit;

    const campaignResultsPagination =
      json.campaignResults && json.campaignResults.find((element: any) => element.totalResults > nextOffset);
    if (campaignResultsPagination || json.totalResults > nextOffset || json.totalCount > nextOffset) {
      console.info('in pagination');
      extras.push(new PaginationComplexResponse(nextOffset));
    }

    return new DataResponse(json, extras);
  }

  async marketers(): Promise<OutbrainSubAccount[]> {
    // https://amplifyv01.docs.apiary.io/#reference/marketers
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

  async campaigns(marketerId: string, offset: number) {
    // https://amplifyv01.docs.apiary.io/#reference/campaigns/campaigns-collection-via-marketer
    const req = await this.request(`marketers/${marketerId}/campaigns`, {offset: offset || 0, limit: 50});
    return new DataResponse(req.data.campaigns, req.extras);
  }

  buildParams(dateRange: DateRange, conversionType: string, page: number) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    return {
      from: start,
      to: end,
      limit: 500,
      includeConversionDetails: true, // #2240
      conversionsByClickDate: Boolean(conversionType), // #2857
      offset: page || 0,
    };
  }

  async performance(dateRange: DateRange, config: OutbrainReportDataConfig, endpoint: string, breakdown: string) {
    const otherParams = this.buildParams(dateRange, config.conversion_type, config.page);
    const additionalParams = breakdown ? {breakdown: breakdown} : {};
    const params: any = {...otherParams, ...additionalParams};

    // https://amplifyv01.docs.apiary.io/#reference/performance-reporting
    const req = await this.request(`reports/marketers/${config.marketer_id}/campaigns/${endpoint}`, params);

    return new DataResponse(req.data.campaignResults, req.extras);
  }

  async performanceContent(dateRange: DateRange, config: OutbrainReportDataConfig) {
    const otherParams = this.buildParams(dateRange, config.conversion_type, config.page);

    // https://amplifyv01.docs.apiary.io/#reference/performance-reporting/promoted-content/retrieve-promoted-content-links-performance-statistics-for-a-marketer
    const req = await this.request(`reports/marketers/${config.marketer_id}/promotedContent`, otherParams);
    return new DataResponse(req.data.results, req.extras);
  }
}
