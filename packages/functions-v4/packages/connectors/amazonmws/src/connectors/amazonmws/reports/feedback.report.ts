import {AmazonMWSAccount} from '../../../amazonmws.account';
import {amazonMWSFeedbackDictionary, amazonMWSMarketplaces} from '../constants';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {BaseReports} from './_amazonMWSBaseReports';

export class AmazonMWSFeedbackReport extends BaseReports {
  type = 'feedback';
  reportType = 'GET_SELLER_FEEDBACK_DATA';

  joins = {orders: {isUnique: true, keys: ['amazon_order_id']}};

  async buildData(res: DataResponse, config: any, account: AmazonMWSAccount) {
    const firstRow = res.at(0);
    // define marketplace for converting date
    // spanish feedback but the default marketplace is USA, convert date like Spain
    const marketPlace = firstRow['Fecha'] ? 'A1RKKUPIHCS9HS' : account.marketplace;

    // translate
    if (firstRow['日付'] || firstRow['Datum'] || firstRow['Fecha']) {
      res.map((datum: any) => {
        const translated: any = {};
        Object.keys(datum).forEach(key => {
          translated[amazonMWSFeedbackDictionary[key] || key] = datum[key]; // replace key name if needed
        });

        return translated;
      });
    }

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);

      fixed.amazon_order_id = fixed.Order_ID;
      delete fixed.Order_ID;

      // build date changed by EU or US (other) region
      if (fixed.Date.includes('.')) {
        fixed.Date = fixed.Date.split('.').join('/');
      }
      const date = fixed.Date.split('/');

      fixed.date = amazonMWSMarketplaces[marketPlace].format
        .replace('XX', '20') // 21st century
        .replace('YY', date[2])
        .replace('MM', date[0].length === 1 ? `0${date[0]}` : date[0])
        .replace('DD', date[1].length === 1 ? `0${date[1]}` : date[1]);

      delete fixed.Date;

      return fixed;
    });
  }
}
