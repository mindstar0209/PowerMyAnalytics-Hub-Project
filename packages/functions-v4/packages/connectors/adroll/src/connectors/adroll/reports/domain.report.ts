import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollAuth} from '../../../auth/adroll.auth';
import {AdRollBaseReport, AdRollInsightsReportConfig} from './_adroll.base.report';

export class AdRollDomainReport extends AdRollBaseReport {
  type = 'domain';

  maxReportDays = Infinity;

  async report(account: AdRollAccount, dateRange: DateRange, config: AdRollInsightsReportConfig) {
    const client = AdRollAuth.getClient(account);

    const currency = this.getAdvertisableCurrency(account, config.eid);
    const req = await client.domainReport(config.eid, dateRange, currency, config.fields);

    const report = req.data.advertisable.byEID.metrics.byDomain.map((datum: any) => ({
      eid: config.eid,
      domain: datum.domain,
      ...datum.summary,
    }));
    return new DataResponse(report);
  }

  queries(account: AdRollAccount) {
    return [];
  }

  reportQueries(account: AdRollAccount) {
    return super.queries(account);
  }
}
