import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatReportDataConfig} from '../constants';

export abstract class SnapchatAccountReport extends DateInvariantConnectorReport<
  SnapchatAccount,
  SnapchatReportDataConfig
> {
  queries(account: SnapchatAccount) {
    const adAccounts = account.adAccounts ?? [];

    return adAccounts.map(a => ({ad_account: a.id}));
  }
}
