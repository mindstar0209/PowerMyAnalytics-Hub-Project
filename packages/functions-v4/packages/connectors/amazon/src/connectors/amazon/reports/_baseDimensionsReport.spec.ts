import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonAdsAccount} from '../../../amazon.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAPIClient} from '../../../api/amazon.api';
import {AmazonAuth} from '../../../auth/amazon.auth';

import {AmazonAdsReportDataConfig, AmazonBaseDimensionsReport} from './_baseDimensionsReport';

class MockAmazonDimensionsBaseReport extends AmazonBaseDimensionsReport {
  type = 'mock';
  recordType = 'mock';
  buildData(data: DataResponse, profileType?: string): DataResponse {
    return data;
  }
}

describe('Base Performance Report', () => {
  const account = {profiles: [{id: '123456', type: 'seller'}]} as unknown as AmazonAdsAccount;

  let report: AmazonBaseDimensionsReport;

  let dateRange: DateRange;
  let config: AmazonAdsReportDataConfig;
  let reportSpy: jest.SpyInstance;

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {campaignType: 'sp', profile_id: '123456'},
      {campaignType: 'sb', profile_id: '123456'},
    ]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{profile_id: '123456'}]);
  });

  beforeEach(() => {
    report = new MockAmazonDimensionsBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-04-21')};
    config = {type: 'campaigns', profile_id: '123456', campaignType: 'sb'};
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonAPI {
      async adGroupsAndCampaigns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonAPI() as unknown as AmazonAPIClient;
    jest.spyOn(AmazonAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'adGroupsAndCampaigns');
    return reportSpy;
  }

  it('should throw error when account not found', async () => {
    setupMockReport(() => new DataResponse([]));
    config = {type: 'performance_ads', campaignType: 'sb', profile_id: '123'};

    await expect(report.report(account, dateRange, config)).rejects.toThrow('Account not found');
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
