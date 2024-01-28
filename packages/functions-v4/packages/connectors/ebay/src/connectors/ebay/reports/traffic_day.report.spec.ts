import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {EbayAccount} from '../../../ebay.account';
import {EbayConnector} from '../ebay.connector';
import {EbayTrafficDayReport, EbayTrafficDayReportConfig} from './traffic_day.report';

describe('EbayTrafficDayReport', () => {
  const account = {id: '123456'} as unknown as EbayAccount;

  let report: EbayTrafficDayReport;
  let dateRange: DateRange;
  let config: EbayTrafficDayReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new EbayTrafficDayReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'traffic_day'};
    data = [];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{ebayId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    // Setup the mock response, spyOn the request or API method when the report is back.
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new EbayConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new EbayTrafficDayReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get always empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
