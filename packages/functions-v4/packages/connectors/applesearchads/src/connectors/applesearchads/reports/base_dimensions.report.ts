import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';

import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AppleSearchAdsReportDataConfig} from './base_insights.report';

export type AppleSearchAdsDimensionsReportDataConfig = ReportDataConfig;

export interface AppleSearchAdsDimensionParams {
  pagination: any;
}

export abstract class AppleSearchAdsBaseDimensionsReport extends DateInvariantConnectorReport<
  AppleSearchAdsAccount,
  AppleSearchAdsReportDataConfig
> {
  abstract path: string;
  abstract buildData(res: DataResponse): any;

  async report(account: AppleSearchAdsAccount, dateRange: DateRange, config: AppleSearchAdsDimensionsReportDataConfig) {
    const client = AppleSearchAdsAuth.getClient(account);

    const res = await client.dimensionsReport(this.path);
    return this.buildData(res);
  }

  queries(account: AppleSearchAdsAccount): Dictionary[] {
    return [{account_id: account.id}];
  }
}
