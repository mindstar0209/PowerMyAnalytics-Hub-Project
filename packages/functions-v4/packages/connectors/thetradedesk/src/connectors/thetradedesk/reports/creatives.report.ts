import {DateRange} from '@pma/shared/interfaces/date-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport, TheTradeDeskReportConfig} from './_baseReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {pick} from 'lodash';

export class TheTradeDeskCreativesReport extends TheTradeDeskBaseReport {
  type = 'creatives';
  path = 'creative';

  groupKeys = ['advertiser_id'];

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    return await super.report(account, dateRange, config);
  }
  buildData(data: DataResponse): DataResponse {
    return data.map((datum: any) => {
      const creativeData: any = pick(datum, [
        'CreativeId',
        'CreativeName',
        'CreativeType',
        'ShareLink',
        'WillThisBeServedInChina',
      ]);
      creativeData.date = datum.CreatedAtUTC;
      creativeData.Creative = {
        Description: datum.Description,
        Availability: datum.Availability,
        Image: datum.ImageUrl,
        FlightStartDateUTC: datum.FlightStartDateUTC,
        FlightEndDateUTC: datum.FlightEndDateUTC,
        CreatedAtUTC: datum.CreatedAtUTC,
        LastUpdatedAtUTC: datum.LastUpdatedAtUTC,
        AdServerName: datum.ImageAttributes?.AdServerName,
      };

      return creativeData;
    });
  }

  queries(account: TheTradeDeskAccount) {
    return [];
  }

  reportQueries(account: TheTradeDeskAccount) {
    return super.queries(account);
  }
}
