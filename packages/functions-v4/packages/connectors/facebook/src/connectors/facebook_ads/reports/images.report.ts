import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {FacebookAdsReportDataConfig, imagesFields} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';

export class FacebookAdsImagesReport extends DateInvariantConnectorReport<
  FacebookAdsAccount,
  FacebookAdsReportDataConfig
> {
  type = 'images';

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAdsAuth.getClient(account);

    const fields = subsetFields(imagesFields, config.fields);
    const limit = (config.page ? config.page.limit : null) || 500;
    const after = config.page ? config.page.after || undefined : undefined;

    const report = await client.adImages(config.account, fields, {limit}, after);

    const imagesData = report.data.map((d: any) => ({
      image_hash: d.hash,
      image_url: d.permalink_url,
    }));

    return new DataResponse(imagesData, report.extras);
  }

  queries(account: FacebookAdsAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
