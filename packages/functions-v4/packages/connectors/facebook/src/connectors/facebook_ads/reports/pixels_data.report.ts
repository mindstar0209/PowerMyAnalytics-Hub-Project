import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {FacebookAdsReportDataConfig, standardEvents} from '../constants';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export class FacebookAdsPixelsDataReport extends ConnectorReport<FacebookAccount, FacebookAdsReportDataConfig> {
  type = 'pixels_data';

  dataAvailabilityDays = {start: 0, end: 7};

  async report(account: FacebookAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAuth.getClient(account);

    const pixels = await client.pixels(config.account);

    const pixelsData = pixels.data.map(async ({id, name}: any) => {
      const res = await client.stats(id, {
        aggregation: 'event',
        start_time: Math.floor(dateRange.start.getTime() / 1000),
        end_time: Math.floor(dateRange.end.getTime() / 1000),
      });

      return res.data.map((datum: any) => ({
        pixel_id: id,
        name: name,
        date: toShortISO(new Date(datum.start_time)),
        ...this.buildPixelsData(datum, 'value', ['count'], 'count', standardEvents)[0],
      }));
    });
    const data = await Promise.all(pixelsData);

    return new DataResponse(flatArrayList(data));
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
    return resVal.length === 0 ? datum : resVal.map(res => ({...datum, ...res, custom: JSON.stringify(res.custom)}));
  }

  queries(account: FacebookAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }
}
