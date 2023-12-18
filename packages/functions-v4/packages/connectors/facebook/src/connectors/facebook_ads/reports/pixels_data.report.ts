import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {toShortISO, weekTime} from '@pma/shared/utils/date/date';
import {FacebookAdsReportDataConfig, standardEvents} from '../constants';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';

export class FacebookAdsPixelsDataReport extends ConnectorReport<FacebookAdsAccount, FacebookAdsReportDataConfig> {
  type = 'pixels_data';

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAdsAuth.getClient(account);

    let start = dateRange.start;
    const end = dateRange.end;

    // TODO Make this async somehow
    const today = new Date();
    const earliest = new Date(today.getTime() - weekTime);
    if (start < earliest) {
      start = earliest;
    }
    if (start > end) {
      return new DataResponse([]);
    }
    const start_time = Math.floor(start.getTime() / 1000);
    const end_time = Math.floor(end.getTime() / 1000);

    const pixels = await client.pixels(config.account);

    const pixelsData = pixels.data.map(async ({id, name}: any) => {
      const res = await client.stats(id, {
        aggregation: 'event',
        start_time,
        end_time,
      });

      return res.data.map((datum: any) =>
        Object.assign(
          {
            pixel_id: id,
            name: name,
            date: toShortISO(new Date(datum.start_time)),
          },
          ...this.buildPixelsData(datum, 'value', ['count'], 'count', standardEvents)[0]
        )
      );
    });
    const data = await Promise.all(pixelsData);

    return new DataResponse(data.reduce((a, b) => a.concat(b), []));
  }

  private buildPixelsData(
    datum: any,
    key: string,
    valKeys: string[],
    fallbackVal: any,
    allowedChildren?: Set<string>,
    allowNoneCustom = false,
    breakdowns: string[] = []
  ): any[] {
    const results: Dictionary = {};
    const indexKey =
      breakdowns.length === 0 ? () => '' : (actionObj: any) => breakdowns.map(b => actionObj[b]).join('_');

    Object.keys(datum).forEach(k => {
      const v = datum[k];
      if (Array.isArray(v)) {
        v.forEach(o => {
          // As per issues #1232, #1448 - no fallback required when attribution data
          let value = valKeys.length === 0 ? Number(o[fallbackVal]) : 0;
          const iKey = indexKey(o);
          if (!(iKey in results)) {
            results[iKey] = {custom: {}};
            breakdowns.forEach(b => (results[iKey][b] = o[b]));
          }

          const relevantVals = valKeys.filter(val => val in o);

          if (relevantVals.length > 0) {
            value = Number(
              relevantVals
                .map(val => o[val])
                .map(Number)
                .reduce((a, b) => a + b, 0)
            );
          }

          if (
            (allowNoneCustom && (o[key].indexOf('custom') === -1 || o[key].indexOf('app_custom_event') > -1)) ||
            (allowedChildren && allowedChildren.has(o[key]))
          ) {
            results[iKey][k + '_' + o[key]] = value;
          } else {
            results[iKey].custom[k + '_' + o[key]] = String(value); // Cast to string purposefully, for JSON
          }
        });
        delete datum[k];
      }
    });

    if ('quality_ranking' in datum) {
      datum.quality_ranking = readableName(datum.quality_ranking);
    }

    const resVal = Object.values(results);
    return resVal.length === 0
      ? datum
      : resVal.map(res => ({
          ...datum,
          ...res,
          custom: JSON.stringify(res.custom),
        }));
  }

  queries(account: FacebookAdsAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
