import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokConnector} from '../tiktok.connector';
import {TikTokAdsgroupsDimensionsReport} from './adsgroups_dimensions.report';
import fs from 'fs';
import path from 'path';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {TikTokReportDataConfig} from './_baseDimensionsReport';

describe('TikTokAdsgroupsDimensionsReport', () => {
  const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;

  let report: TikTokAdsgroupsDimensionsReport;
  let dateRange: DateRange;
  let config: TikTokReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TikTokAdsgroupsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'adsgroups_dimensions', account_id: '123'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/adsgroupsDimensions.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}, {account_id: '456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTikTokAPI {
      async dimensionsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTikTokAPI() as unknown as TikTokAPIClient;
    jest.spyOn(TikTokAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'dimensionsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TikTokConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new TikTokAdsgroupsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'undefined',
    {type: 'adsgroups_dimensions', account_id: '123'}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an adsgroups dimensions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const adsgroupsDimensions = await report.report(account, dateRange, config);

    expect(adsgroupsDimensions.data[0]).toHaveProperty('create_time');
    expect(adsgroupsDimensions.data[0].optimize_goal).toEqual('REACH');
    expect(adsgroupsDimensions.data[0].bid).toEqual(0.4);
    expect(adsgroupsDimensions.data[0].adgroup_status).toEqual('Advertising in delivery');
    expect(adsgroupsDimensions.data[0].budget_mode).toEqual('Total');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: {page: 1000}});

    expect(reportSpyOn).toHaveBeenCalledWith(
      expect.stringContaining('adgroup/get/'),
      expect.objectContaining({page: 1000})
    );
    expect(res).toEqual(new DataResponse([], extras));
  });
});
