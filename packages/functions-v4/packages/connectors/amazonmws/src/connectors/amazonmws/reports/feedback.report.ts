import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {amazonMWSFeedbackDictionary, amazonMWSMarketplaces} from '../constants';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {baseBuildData} from './util';

export class AmazonMwsFeedbackReport extends BaseReports {
  type = 'feedback';

  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {orders: {isUnique: true, keys: ['amazon_order_id']}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  async buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res, config, account);

    // define marketplace for converting date
    let marketPlace = account.marketplace;
    if (res.at(0)['Fecha']) {
      // spanish feedback but the default market place is USA, convert date like Spain
      marketPlace = 'A1RKKUPIHCS9HS';
    }

    // translate
    if (res.at(0)['日付'] || res.at(0)['Datum'] || res.at(0)['Fecha']) {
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
