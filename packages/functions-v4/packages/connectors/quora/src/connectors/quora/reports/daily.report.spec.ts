import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {QuoraAccount} from '../../../quora.account';
import {QuoraConnector} from '../quora.connector';
import {QuoraDailyReport} from './daily.report';
import {QuoraAPIClient} from '../../../api/quora.api';
import {QuoraAuth} from '../../../auth/quora.auth';
import fs from 'fs';
import path from 'path';
import {QuoraReportDataConfig} from './_base.report';

describe('QuoraDailyReport', () => {
  const account = {
    id: '123456',
    name: '123456',
    accounts: [
      {
        campaigns: [
          {id: '121212', name: 'Test Campaign1'},
          {id: '121213', name: 'Test Campaign2'},
        ],
        currency: 'USD',
        id: '111111',
        name: 'Testy McTesterson',
      },
    ],
  } as unknown as QuoraAccount;

  let report: QuoraDailyReport;
  let dateRange: DateRange;
  let config: QuoraReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new QuoraDailyReport();
    dateRange = {start: new Date('2023-05-17'), end: new Date('2023-05-27')};
    config = {type: 'daily', account_id: '111111', attribution_windows: ''};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'dailyAccount.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '111111', attribution_windows: ''}]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '111111', attribution_windows: ''}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockQuoraAPI {
      async requestReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockQuoraAPI() as unknown as QuoraAPIClient;
    jest.spyOn(QuoraAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'requestReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new QuoraConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new QuoraDailyReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('daily report should work', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse(data));

    expect(res.data[0]).toHaveProperty('date');
    expect(res.data[0]).not.toHaveProperty('startDate');
    expect(res.data[0]).not.toHaveProperty('endDate');

    expect(res.data[0].spend).toEqual(55);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('111111', {
      attributionWindows: 'CLICK_28_DAY,VIEW_1_DAY',
      conversionTypes:
        'Generic,AppInstall,Purchase,GenerateLead,CompleteRegistration,AddPaymentInfo,AddToCart,AddToWishlist,InitiateCheckout,Search',
      endDate: '2023-05-27',
      fields: 'clicks,conversions,impressions,spend,leadsGenerated,formCompletionRate',
      granularity: 'DAY',
      level: 'ACCOUNT',
      offset: 1000,
      startDate: '2023-05-17',
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
