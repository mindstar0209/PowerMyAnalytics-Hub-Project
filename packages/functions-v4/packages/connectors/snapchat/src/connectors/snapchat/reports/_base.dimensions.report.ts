import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatDimensionsReportDataConfig} from '../constants';

export abstract class SnapchatBaseDimensionsReport extends DateInvariantConnectorReport<
  SnapchatAccount,
  SnapchatDimensionsReportDataConfig
> {
  queries(account: SnapchatAccount) {
    const adAccounts = account.adAccounts ?? [];

    return adAccounts.map(a => ({
      ad_account: a.id,
    }));
  }
}
