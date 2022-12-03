import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleAuth} from '../../../auth/shareasale.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

export type ShareASaleBalanceReportConfig = ReportDataConfig;

export class ShareASaleBalanceReport extends LifetimeConnectorReport<ShareASaleAccount, ShareASaleBalanceReportConfig> {
  type = 'balance';

  groupKeys = ['account_id'];

  async report(account: ShareASaleAccount, dateRange: DateRange, config: ShareASaleBalanceReportConfig) {
    const client = ShareASaleAuth.getClient(account);

    const balance = await client.balanceReport();
    const today = toShortISO(new Date());

    return balance.map(b => ({...b, date: today}));
  }
}
