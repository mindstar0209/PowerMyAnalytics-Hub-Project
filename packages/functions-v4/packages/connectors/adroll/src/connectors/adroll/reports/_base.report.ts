import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AdRollAccount} from '../../../adroll.account';

export interface AdRollInsightsReportConfig extends ReportDataConfig {
  eid: string;
}

export abstract class AdRollBaseReport extends ConnectorReport<AdRollAccount, AdRollInsightsReportConfig> {
  isDateRangeExclusive = true;
  maxReportDays = 30;

  protected getAdvertisableCurrency(account: AdRollAccount, eid: string) {
    const advertisables = account.advertisables ?? [];
    const advertisable = advertisables.find(a => a.eid === eid);
    return advertisable?.currency ?? 'USD';
  }

  queries(account: AdRollAccount) {
    const advertisables = account.advertisables ?? [];
    return advertisables.map(a => ({eid: a.eid}));
  }
}
