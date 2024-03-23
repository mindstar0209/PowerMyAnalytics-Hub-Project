import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {FacebookAdsReportDataConfig, imagesFields} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';

export class FacebookAdsImagesReport extends DateInvariantConnectorReport<
  FacebookAccount,
  FacebookAdsReportDataConfig
> {
  type = 'images';

  async report(account: FacebookAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAuth.getClient(account);

    const fields = subsetFields(imagesFields, config.fields);
    const limit = (config.page ? config.page.limit : null) || 500;
    const after = config.page ? config.page.after || undefined : undefined;

    const report = await client.images(config.account, fields, {limit}, after);

    return report.map((d: any) => ({
      // #4434
      image_hash: d.hash === 'EMPTY_CHILD_ATTACHMENTS_PLACEHOLDER' ? null : d.hash,
      image_url: d.permalink_url,
    }));
  }

  queries(account: FacebookAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }
}
