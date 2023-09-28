import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatReportDataConfig} from '../constants';
import {snapchatDefaultQueries} from './util';

export abstract class SnapchatDimensionsBaseReport extends DateInvariantConnectorReport<
  SnapchatAccount,
  SnapchatReportDataConfig
> {
  queries(account: SnapchatAccount) {
    return snapchatDefaultQueries(account);
  }
}
