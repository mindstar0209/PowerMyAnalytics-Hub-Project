import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {SnapchatAccount} from '../../../snapchat.account';

import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export interface SnapchatReportDataConfig extends ReportDataConfig {
  ad_account: string;
  attribution_windows?: string;
  conversion_type?: string;
}

export abstract class SnapchatAccountReport extends DateInvariantConnectorReport<
  SnapchatAccount,
  SnapchatReportDataConfig
> {
  queries(account: SnapchatAccount) {
    const adAccounts = account.adAccounts ?? [];

    return adAccounts.map(a => ({ad_account: a.id}));
  }
}
