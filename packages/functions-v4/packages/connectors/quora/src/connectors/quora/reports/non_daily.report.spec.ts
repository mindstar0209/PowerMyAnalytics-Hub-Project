import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {QuoraAccount} from '../../../quora.account';
import {QuoraConnector} from '../quora.connector';
import {QuoraNonDailyReport} from './non_daily.report';
import {QuoraAPIClient} from '../../../api/quora.api';
import {QuoraAuth} from '../../../auth/quora.auth';
import fs from 'fs';
import path from 'path';
import {QuoraReportDataConfig} from './_base.report';

describe('QuoraNonDailyReport', () => {
  const account = {
    id: '123456',
    name: '123456',
    accounts: [
      {
        currency: 'USD',
        id: '111111',
        name: 'Testy McTesterson',
      },
    ],
  } as unknown as QuoraAccount;

  let report: QuoraNonDailyReport;
  let dateRange: DateRange;
  let config: QuoraReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new QuoraNonDailyReport();
    dateRange = {start: new Date('2023-05-17'), end: new Date('2023-05-27')};
    config = {type: 'non_daily', account_id: '111111', attribution_windows: ''};
    data = [];
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get correct reportQueries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{account_id: '111111', attribution_windows: ''}]);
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
    new QuoraNonDailyReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get non-daily report with level ACCOUNT', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyAccount.json'))));
    config.fields = ['conversions'];
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0]).toHaveProperty('date', dateRange.start);
  });

  it('should get non-daily report with level CAMPAIGN', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyCampaign.json'))));
    config.fields = ['campaignName'];
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0]).toHaveProperty('date', dateRange.start);
    expect(res[0]).toHaveProperty('dailyBudget', 10);
    expect(res[0]).toHaveProperty('lifetimeBudget', null);
  });

  it('should get non-daily report with level AD_SET', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyAdSet.json'))));
    config.fields = ['adSetName'];
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0]).toHaveProperty('date', dateRange.start);
    expect(res[0]).toHaveProperty('bidAmount', 8.27);
  });

  it('should get non-daily report with level AD', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyAd.json'))));
    config.fields = ['adId'];
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0]).toHaveProperty('date', dateRange.start);
    expect(res[0]).toHaveProperty('landingURL', data[0].landingURL);

    expect(res[0].utm).toHaveProperty('source', 'quora');
    expect(res[0].utm).toHaveProperty('medium', 'cpc');
    expect(res[0].utm).toHaveProperty('campaign', 'Data destinations');
    expect(res[0].utm).toHaveProperty('content', 'Easy Data Studio Integrations');
    expect(res[0].utm).toHaveProperty('term', 'Google Data Studio');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    config.fields = ['conversions']; // if not set, the report will return empty array

    const res = await report.report(account, dateRange, {...config, page: '1000'});

    expect(reportSpyOn).toHaveBeenCalledWith(
      expect.stringContaining('111111'),
      expect.objectContaining({offset: '1000'})
    );
    expect(res).toEqual(new DataResponse([], extras));
  });
});
