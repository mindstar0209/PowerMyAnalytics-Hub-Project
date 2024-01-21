import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {EbayAccount} from '../../../ebay.account';
import {EbayConnector} from '../ebay.connector';
import {EbayTrafficListingReport, EbayTrafficListingReportConfig} from './traffic_listing.report';

describe('EbayTrafficListingReport', () => {
  const account = {id: '123456'} as unknown as EbayAccount;

  let report: EbayTrafficListingReport;
  let dateRange: DateRange;
  let config: EbayTrafficListingReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new EbayTrafficListingReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'traffic_listing'};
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
    new EbayTrafficListingReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get always empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
