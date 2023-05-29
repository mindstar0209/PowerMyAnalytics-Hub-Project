import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokReportDataConfig} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';

export class TikTokBalanceReport extends LifetimeConnectorReport<TikTokAccount> {
  type = 'balance';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['account_id'];

  maxReportDays = Infinity;

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);

    if (!adAccount) {
      return new DataResponse([]);
    }
    const report = [
      {
        date: toShortISO(new Date()),
        balance: adAccount.balance,
      },
    ];
    return new DataResponse(report);
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
