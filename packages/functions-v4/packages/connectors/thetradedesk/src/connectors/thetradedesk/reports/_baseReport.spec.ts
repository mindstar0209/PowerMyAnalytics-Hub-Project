import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport, TheTradeDeskReportConfig} from './_baseReport';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';

class MockTheTradeDeskBaseReport extends TheTradeDeskBaseReport {
  type = 'mock';
  path = 'campaigns';
  groupKeys = ['advertiser_id'];

  buildData(): any {
    return new DataResponse([]);
  }
}

describe('Base Report', () => {
  const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TheTradeDeskAccount;

  let report: TheTradeDeskBaseReport;
  let data: any[];
  let dateRange: DateRange;
  let config: TheTradeDeskReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockTheTradeDeskBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'campaigns', advertiser_id: 'xyz'};
    // data ;
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{advertiser_id: 'abc'}, {advertiser_id: 'xyz'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTheTradeDeskAPI {
      async baseReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTheTradeDeskAPI() as unknown as TheTradeDeskAPIClient;
    jest.spyOn(TheTradeDeskAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'baseReport');
    return reportSpy;
  }

  it('should throw unrecoverable error when advertiser is not found', async () => {
    config.advertiser_id = 'fake-account';
    setupMockReport(() => new DataResponse(data));
    await expect(report.report(account, dateRange, config)).rejects.toThrow('Advertiser not found');
  });
});
