import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {baseBuildData} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsReturnsFBAReport extends BaseReports {
  type = 'returns_FBA';
  reportType = 'GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA';

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    return await super.report(account, dateRange, config);
  }
  async buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.amazon_order_id = fixed.order_id;
      fixed.date = fixed.return_date;
      fixed.quantity_returned_FBA = fixed.quantity;
      delete fixed.order_id;
      delete fixed.return_date;
      delete fixed.quantity;

      fixed.reason = fixed.reason.split('_').join(' ').toLowerCase();

      return fixed;
    });
  }

  reportQueries(account: AmazonMwsAccount) {
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }
    return super.reportQueries(account);
  }
}
