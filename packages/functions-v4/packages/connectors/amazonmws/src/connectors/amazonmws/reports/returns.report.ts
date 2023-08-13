import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {baseBuildData} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

const amazonMWSReturnsDictionary: Dictionary<string> = {
  'Item Name': 'Item name',
  'Order Amount': 'Order amount',
  'SafeT Action reason': 'SafeT action reason',
  'Refunded Amount': 'Refunded amount',
};

export class AmazonMwsReturnsReport extends BaseReports {
  type = 'returns';
  reportType = 'GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE';

  maxReportDays = 60;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  async buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);

    if (res.at(0)['Item Name']) {
      res.map((datum: any) => {
        const translated: any = {};
        Object.keys(datum).forEach(key => {
          translated[amazonMWSReturnsDictionary[key] || key] = datum[key]; // replace key name if needed
        });

        return translated;
      });
    }

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);

      if (!Number(fixed.Return_quantity)) {
        // getting the name in the quantity field (amazon oder id: 112-9839305-4540205, account: amazonmws-A36V129THKWMHL)
        throw new Error('return quantity should be a number');
      }

      fixed.amazon_order_id = fixed.Order_ID;
      delete fixed.Order_ID;
      fixed.asin = fixed.ASIN;
      delete fixed.ASIN;
      fixed.date = new Date(fixed.Return_request_date + ' 00:00:00-0').toISOString().substring(0, 10);
      delete fixed.Return_request_date;
      fixed.Order_date = new Date(fixed.Order_date + ' 00:00:00-0').toISOString().substring(0, 10);

      return fixed;
    });
  }
}
