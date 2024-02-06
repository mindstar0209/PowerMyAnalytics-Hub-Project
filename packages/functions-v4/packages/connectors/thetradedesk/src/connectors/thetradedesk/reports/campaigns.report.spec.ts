import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskCampaignsReport} from './campaigns.report';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {TheTradeDeskBaseReportConfig} from './_baseReport';

describe('TheTradeDeskCampaignsReport', () => {
  const account = {id: 'partner-id', advertisers: [{id: 'xyz'}, {id: 'abc'}]} as unknown as TheTradeDeskAccount;

  let report: TheTradeDeskCampaignsReport;
  let dateRange: DateRange;
  let config: TheTradeDeskBaseReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TheTradeDeskCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', advertiser_id: 'abc'};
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

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: {PageStartIndex: 1000}});

    expect(reportSpyOn).toHaveBeenCalledWith(expect.objectContaining({PageStartIndex: 1000}));
    expect(res).toEqual(new DataResponse([], extras));
  });
});
