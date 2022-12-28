import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollAuth} from '../../../auth/adroll.auth';
import {AdRollBaseReport, AdRollInsightsReportConfig} from './_base.report';

export class AdRollAdvertisablesReport extends AdRollBaseReport {
  type = 'advertisables';

  async report(account: AdRollAccount, dateRange: DateRange, config: AdRollInsightsReportConfig) {
    const client = AdRollAuth.getClient(account);

    const currency = this.getAdvertisableCurrency(account, config.eid);
    const advertisables = await client.advertisablesReport(config.eid, dateRange, currency, config.fields);

    const byEID = advertisables.data.advertisable.byEID;
    const report = byEID.metrics.byDate.map((datum: any) => {
      return Object.assign({eid: byEID.eid, name: byEID.name}, datum);
    });
    return new DataResponse(report);
  }
}
