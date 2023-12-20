import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {FacebookAdsReportDataConfig, pixelsFields} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class FacebookAdsPixelsListReport extends ConnectorReport<FacebookAdsAccount, FacebookAdsReportDataConfig> {
  type = 'pixels_list';

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAdsAuth.getClient(account);

    const fields = subsetFields(pixelsFields, config.fields, ['creation_time']);

    const pixels = await client.pixels(config.account, fields);

    const report = pixels.data.map((p: any) => {
      const id = p.id;
      delete p.id;

      return {
        pixel_id: id,
        date: toShortISO(new Date(p.creation_time)),
        ...p,
      };
    });

    return new DataResponse(report);
  }

  queries(account: FacebookAdsAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
