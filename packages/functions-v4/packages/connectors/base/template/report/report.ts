import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {__REPORT_CLASS__} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {__PROVIDER_NAME__Account} from '../../../__PROVIDER_TYPE__.account';
import {__PROVIDER_NAME__Auth} from '../../../auth/__PROVIDER_TYPE__.auth';

export type __REPORT_CLASS_NAME__Config = ReportDataConfig;

export class __REPORT_CLASS_NAME__ extends __REPORT_CLASS__<__PROVIDER_NAME__Account, __REPORT_CLASS_NAME__Config> {
  type = '__REPORT_TYPE__';

  __REPORT_PARAMS__;

  async report(account: __PROVIDER_NAME__Account, dateRange: DateRange, config: __REPORT_CLASS_NAME__Config) {
    // const client = __PROVIDER_NAME__Auth.getClient(account);

    // TODO
    /*
    __REPORT_METHOD__
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: __PROVIDER_NAME__Account) {
    // TODO
    /*
    __QUERIES_METHOD__
    */
    return [];
  }
}
