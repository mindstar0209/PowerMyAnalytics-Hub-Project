import {AmazonMWSAccount} from '../../../amazonmws.account';
import {BaseReports} from './_baseReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsReturnsFBAReport extends BaseReports {
  type = 'returns_FBA';
  reportType = 'GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA';

  async buildData(res: DataResponse, config: any, account: AmazonMWSAccount) {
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

  queries(account: AmazonMWSAccount) {
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }
    return super.queries(account);
  }
}
