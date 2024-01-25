import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {PinterestAccount} from '../../../pinterest.account';
import {PinterestAdsConnector} from '../pinterest_ads.connector';
import {PinterestAdsDimensionsReport, PinterestAdsDimensionsReportConfig} from './_dimensions.report';
import {PinterestAPIClient} from '../../../api/pinterest.api';
import {PinterestAuth} from '../../../auth/pinterest.auth';

class MockPinterestAdsDimensionsReport extends PinterestAdsDimensionsReport {
  type = 'ads';
  idKey = 'ad_id';
  dateFields = ['created_time', 'updated_time'];
  deleteFields = ['tracking_urls', 'rejected_reasons', 'rejection_labels'];
  currencyFields = ['currency_field'];
}

describe('PinterestAdsDimensionsReport', () => {
  const account = {
    id: '123456',
    advertisers: [{id: '123456', name: 'Test Advertiser', currency: 'ILS'}],
  } as unknown as PinterestAccount;

  let report: PinterestAdsDimensionsReport;
  let dateRange: DateRange;
  let config: PinterestAdsDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MockPinterestAdsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', advertiser_id: '123'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{advertiser_id: '123456'}]);
  });

  let reportSpy: jest.SpyInstance;

  function setupMockReport(func: CallableFunction) {
    class MockPinterestAPIClient {
      async dimensions(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockPinterestAPIClient() as unknown as PinterestAPIClient;
    jest.spyOn(PinterestAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'dimensions');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new PinterestAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new MockPinterestAdsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({bookmark: 'testToken'})];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: {bookmark: 'testToken'}});

    expect(reportSpyOn).toHaveBeenCalledWith('123', 'ads', {bookmark: 'testToken', page_size: 250});

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should convert seconds timestamp to valid date for dateFields property', async () => {
    setupMockReport(
      () =>
        new DataResponse([
          {
            created_time: 1,
            updated_time: Math.round(new Date('1991-04-27').getTime() / 1000),
          },
        ])
    );

    const res = await report.report(account, dateRange, config);
    const datum = res.data[0].ad;

    expect(datum).toEqual({
      created_time: new Date(1000),
      updated_time: new Date('1991-04-27'),
    });
  });

  it('should convert microdollars to dollars for currencyFields property', async () => {
    setupMockReport(() => new DataResponse([{currency_field: 9999999}]));

    const res = await report.report(account, dateRange, config);
    const datum = res.data[0].ad;

    expect(datum).toEqual({currency_field: 9.999999});
  });

  it('should not pass fields in deleteFields property', async () => {
    setupMockReport(
      () =>
        new DataResponse([
          {
            ad_id: '123',
            tracking_urls: '123',
            rejected_reasons: '123',
            rejection_labels: '123',
            last_thing: '123',
          },
        ])
    );

    const res = await report.report(account, dateRange, config);
    const datum = res.data[0].ad;
    expect(datum).not.toHaveProperty('tracking_urls');
    expect(datum).not.toHaveProperty('rejected_reasons');
    expect(datum).not.toHaveProperty('rejection_labels');
  });

  it('should include all "fixed" fields, and remove originals', async () => {
    setupMockReport(
      () =>
        new DataResponse([
          {
            campaign_id: '123',
            ad_group_id: '456',
            last_thing: '789',
          },
        ])
    );

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(
      new DataResponse([
        {
          CAMPAIGN_ID: '123',
          AD_GROUP_ID: '456',
          PIN_PROMOTION_ID: null,
          PIN_ID: null,
          ad: {
            last_thing: '789',
          },
        },
      ])
    );
  });

  it('should make report type singular (remove last character "s")', async () => {
    setupMockReport(() => new DataResponse([{}]));

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(
      new DataResponse([
        {
          CAMPAIGN_ID: null,
          AD_GROUP_ID: null,
          PIN_PROMOTION_ID: null,
          PIN_ID: null,
          ad: {}, // Singular "ad", not "ads"
        },
      ])
    );
  });
});
