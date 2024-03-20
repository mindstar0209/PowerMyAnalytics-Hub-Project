import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskCampaignsReport} from './campaigns.report';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {TheTradeDeskReportConfig} from './_baseReport';
import fs from 'fs';
import path from 'path';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TheTradeDeskConnector} from '../thetradedesk.connector';

describe('TheTradeDeskCampaignsReport', () => {
  const account = {id: 'partner-id', advertisers: [{id: 'kymqvpi'}, {id: 'abc'}]} as unknown as TheTradeDeskAccount;

  let report: TheTradeDeskCampaignsReport;
  let dateRange: DateRange;
  let config: TheTradeDeskReportConfig;
  let data: any;

  beforeEach(() => {
    report = new TheTradeDeskCampaignsReport();
    dateRange = {start: new Date('2023-04-27'), end: new Date('2023-04-27')};
    config = {type: 'campaigns', advertiser_id: 'kymqvpi'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaigns.json'))));
  });

  it('should get the correct report type', async () => {
    expect(report.type).toEqual('campaigns');
  });

  function setupMockReport(func: CallableFunction) {
    class MockTheTradeDeskAPI {
      async baseReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTheTradeDeskAPI() as unknown as TheTradeDeskAPIClient;
    jest.spyOn(TheTradeDeskAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'baseReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TheTradeDeskConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new TheTradeDeskCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {advertiser_id: 'abc'}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should report campaigns report', async () => {
    setupMockReport(() => new DataResponse(data));

    const campaigns = (await report.report(account, dateRange, config)).data;

    expect(campaigns[0].date).toEqual(data[0].StartDate);
    expect(campaigns[0].CampaignId).toEqual('3727e08');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: {PageStartIndex: 1000}});

    expect(reportSpyOn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({PageStartIndex: 1000}));
    expect(res).toEqual(new DataResponse([], extras));
  });
});
