import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {FacebookAdsReportDataConfig, pixelsFields} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';

export class FacebookAdsPixelsListReport extends ConnectorReport<FacebookAccount, FacebookAdsReportDataConfig> {
  type = 'pixels_list';

  async report(account: FacebookAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAuth.getClient(account);

    const fields = subsetFields(pixelsFields, config.fields, ['creation_time']);

    const pixels = await client.pixels(config.account, fields);

    return pixels.map((p: any) => {
      const id = p.id;
      delete p.id;

      return {
        pixel_id: id,
        date: toShortISO(new Date(p.creation_time)),
        ...p,
      };
    });
  }

  queries(account: FacebookAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }
}
