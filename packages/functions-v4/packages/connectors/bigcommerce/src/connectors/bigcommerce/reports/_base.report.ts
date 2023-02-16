import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface BigCommerceBaseReportConfig extends ReportDataConfig {
  page?: number;
}

export abstract class BigCommerceBaseReport extends ConnectorReport<BigCommerceAccount, BigCommerceBaseReportConfig> {
  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceBaseReportConfig) {
    return new DataResponse([]);
  }
}
