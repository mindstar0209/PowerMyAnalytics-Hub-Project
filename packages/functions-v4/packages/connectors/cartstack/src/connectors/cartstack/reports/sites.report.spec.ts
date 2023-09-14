import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CartStackAccount} from '../../../cartstack.account';
import {CartStackConnector} from '../cartstack.connector';
import {CartStackSitesReport, CartStackSitesReportConfig} from './sites.report';
import {CartStackAPIClient} from '../../../api/cartstack.api';
import {CartStackAuth} from '../../../auth/cartstack.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import fs from 'fs';
import path from 'path';

describe('CartStackSitesReport', () => {
  let report: CartStackSitesReport;
  const account: CartStackAccount = {id: '123456'} as unknown as CartStackAccount;
  let dateRange: DateRange;
  let config: CartStackSitesReportConfig;
  let data: any;

  beforeEach(() => {
    report = new CartStackSitesReport();
    dateRange = {start: new Date('2021-12-04'), end: new Date('2021-12-07')};
    config = {type: 'sites'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'sitesReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{site_id: '123456'}]);
  });

  let reportSpy: jest.SpyInstance;

  function setupMockReport(func: CallableFunction) {
    class MockCartStackAPIClient extends CartStackAPIClient {
      async sitesReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCartStackAPIClient(account) as unknown as CartStackAPIClient;
    jest.spyOn(CartStackAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'sitesReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CartStackConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new CartStackSitesReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    const emptyReport = [
      {
        site: {
          URL: 'www.hotelsolyluna.com',
        },
        query: {
          'Site ID': 'k5JcXVtK',
          'Start Date': '2021-12-04',
          'End Date': '2022-12-05',
        },
        dashboard: {
          daily: [],
        },
      },
    ];
    setupMockReport(() => new DataResponse(emptyReport));
    const req = await report.report(account, dateRange, config);

    expect(req.data.length).toEqual(2); //padding
  });

  it('should return site report', async () => {
    setupMockReport(() => new DataResponse(data));
    dateRange = {start: new Date('2021-12-04'), end: new Date('2021-12-07')};
    const req = await report.report(account, dateRange, config);

    expect(req.data[0]['Arrived_Count']).toEqual(0);
    expect(req.data[0]).toHaveProperty('site_url');
    expect(req.data[0]).toHaveProperty('date');
    expect(req.data[0]).not.toHaveProperty('Date');
  });

  it('should create padding days ', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.find((datum: any) => datum.date === toShortISO(dateRange.start)).toBeTruthy);
    expect(res.data.find((datum: any) => datum.date === toShortISO(dateRange.end)).toBeTruthy);
  });
});
