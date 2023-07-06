import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {amazonMWSFeedbackDictionary, amazonMWSMarketplaces} from '../constants';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';

export class AmazonMwsFeedbackReport extends BaseReports {
  type = 'feedback';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  isDateRangeExclusive = true;

  joins = {orders: {isUnique: true, keys: ['amazon_order_id']}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  async buildDataReport(report: any, config: any, account: AmazonMwsAccount) {
    super.buildDataReport(report, config, account);

    // define marketplace for converting date
    let marketPlace = account.marketplace;
    if (report.at(0)['Fecha']) {
      // spanish feedback but the default market place is USA, convert date like Spain
      marketPlace = 'A1RKKUPIHCS9HS';
    }

    // translate
    if (report.at(0)['日付'] || report.at(0)['Datum'] || report.at(0)['Fecha']) {
      report.map((datum: any) => {
        const translated: any = {};
        Object.keys(datum).forEach(key => {
          translated[amazonMWSFeedbackDictionary[key] || key] = datum[key]; // replace key name if needed
        });

        return translated;
      });
    }

    return report.map((datum: any) => {
      const fixed = fixKeysName(datum);

      fixed.amazon_order_id = fixed.Order_ID;
      delete fixed.Order_ID;

      // build date changed by EU or US (other) region
      if (fixed.Date.indexOf('.') > -1) {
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
