import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {TikTokAdsDimensionsReportConfig, TikTokBaseDimensionsReport} from './_baseDimensionsReport';
import {TikTokAccount} from '../../../tiktok.account';
import {} from './_baseInsightsReports';
import {DateRange} from '@pma/shared/interfaces/date-range';
import fs from 'fs';
import path from 'path';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import {TikTokAuth} from '../../../auth/tiktok.auth';

class MockTikTokDimensionsBaseReport extends TikTokBaseDimensionsReport {
  type = 'mock';
  path = 'mock';
  buildData(data: DataResponse): void {
    data;
  }
}
describe('Base dimension Report', () => {
  const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;

  let report: TikTokBaseDimensionsReport;
  let data: any[];
  let dateRange: DateRange;
  let config: TikTokAdsDimensionsReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockTikTokDimensionsBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'ads', account_id: '123'};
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

  it('should throw unrecoverable error when subaccount is not found', async () => {
    config.account_id = '12';
    setupMockReport(() => new DataResponse(data));
    await expect(report.report(account, dateRange, config)).rejects.toThrow('Ad account not found');
  });
});
