import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {QuoraAccount} from '../../../quora.account';
import {QuoraConnector} from '../quora.connector';
import {QuoraNonDailyReport} from './non_daily.report';
import {QuoraDailyReport} from './daily.report';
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

  it('should get the correct reportQueries', async () => {
    const report_queries = report.reportQueries(account as any);

    expect(report_queries).toEqual([{account_id: '111111', attribution_windows: ''}]);
  });

  it('should get the empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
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

  it('should get non-daily report with level ACCOUNT', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyAccount.json'))));
    setupMockReport(() => new DataResponse(data));
    // TODO: config.fields = ['pick field one from constant to test each use case'];

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0].conversions).toHaveProperty('AddToCart');
    expect(res[0].conversions).toHaveProperty('AddPaymentInfo');
    expect(res[0].conversions).toHaveProperty('CompleteRegistration');
  });

  it('should get non-daily report with level CAMPAIGN', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyCampaign.json'))));
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0]).toHaveProperty('campaignId', 422212466350787);
    expect(res[0]).toHaveProperty('campaignName', 'Topics');
    expect(res[0]).toHaveProperty('status', 'PAUSED');
    expect(res[0]).toHaveProperty('dailyBudget', 10);
    expect(res[0]).toHaveProperty('lifetimeBudget', null);
    expect(res[0]).toHaveProperty('date', dateRange.start);
  });

  it('should get non-daily report with level AD_SET', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyAdSet.json'))));
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0]).toHaveProperty('date', dateRange.start);
    expect(res[0]).toHaveProperty('adSetId', 316659351216650);
    expect(res[0]).toHaveProperty('adSetName', 'Google Data Studio');
    expect(res[0]).toHaveProperty('bidAmount', 8.27);
    expect(res[0].conversions).toHaveProperty('AddToCart', 0);
    expect(res[0].conversions).toHaveProperty('AddPaymentInfo', 0);
    expect(res[0].conversions).toHaveProperty('CompleteRegistration', 0);
    expect(res[0].conversions).toHaveProperty('InitiateCheckout', 0);
  });

  it('should get non-daily report with level AD', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'nonDailyAd.json'))));
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res).toBeDefined();
    expect(res[0]).toHaveProperty('date', dateRange.start);
    expect(res[0]).toHaveProperty('adId', 211106235891373);
    expect(res[0]).toHaveProperty('adName', 'Easy Data Studio Integrations');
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

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('111111', {
      attributionWindows: 'CLICK_28_DAY,VIEW_1_DAY',
      conversionTypes:
        'Generic,AppInstall,Purchase,GenerateLead,CompleteRegistration,AddPaymentInfo,AddToCart,AddToWishlist,InitiateCheckout,Search',
      endDate: '2023-05-27',
      fields: 'conversions',
      level: 'ACCOUNT',
      offset: 1000,
      startDate: '2023-05-17',
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
