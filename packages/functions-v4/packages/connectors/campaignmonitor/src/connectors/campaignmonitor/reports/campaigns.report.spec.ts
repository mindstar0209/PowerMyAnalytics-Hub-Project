import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorCampaignsReport, CampaignMonitorCampaignsReportConfig} from './campaigns.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';

describe('CampaignMonitorCampaignsReport', () => {
  const account = {
    id: 'testy-tester@testercloud-com',
    email: 'testy.tester@testercloud.com',
    name: 'Testy Tester',
    clients: [
      {
        id: '111111111111111111111111111111111',
        currency: 'USD',
        name: 'Testy Tester',
        campaigns: ['ff4027240fbc69c8d129ada5cece7bd7', 'gdf654d65fg46fd546fgd54fgd65fd4'],
      },
      {
        id: '222222222222222222222222222222',
        currency: 'USD',
        name: 'Testy Tester',
        campaigns: ['96d68d840eca9cd845d55a6c78e72873', 'a98e7r9a84f65a6a84w8f654gs89rg4r'],
      },
    ],
  } as CampaignMonitorAccount;

  let report: CampaignMonitorCampaignsReport;
  let dateRange: DateRange;
  let config: CampaignMonitorCampaignsReportConfig;
  let data: any[];
  let secondaryData: any[];

  beforeEach(() => {
    report = new CampaignMonitorCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {
      type: 'campaigns',
      campaign_id: 'ff4027240fbc69c8d129ada5cece7bd7',
      client_id: '6a15598527185158b2690e852073291a',
    };
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaignsReport.json'))));
    secondaryData = JSON.parse(
      String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaignsReportHelper.json')))
    );
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {
        campaign_id: 'ff4027240fbc69c8d129ada5cece7bd7',
        client_id: '111111111111111111111111111111111',
      },
      {
        campaign_id: 'gdf654d65fg46fd546fgd54fgd65fd4',
        client_id: '111111111111111111111111111111111',
      },
      {
        campaign_id: '96d68d840eca9cd845d55a6c78e72873',
        client_id: '222222222222222222222222222222',
      },
      {
        campaign_id: 'a98e7r9a84f65a6a84w8f654gs89rg4r',
        client_id: '222222222222222222222222222222',
      },
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockCampaignMonitorAPI {
      async getCampaignsReport(...args: any[]) {
        return func(...args);
      }
      async getListCampaignsJourneys(...args: any[]) {
        return secondaryData;
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'getCampaignsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CampaignMonitorConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new CampaignMonitorCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get campaigns report', async () => {
    setupMockReport(() => new DataResponse(data));

    const returednQuery = jest.spyOn(CampaignMonitorCampaignsReport.prototype, 'reportHelper');

    returednQuery.mockImplementation(() => {
      return Promise.resolve([
        {
          WorldviewURL: 'http://powermyanalytics1.createsend.com/reports/wv/t/36B64ACD135708B02540EF23F30FEDED',
          Forwards: 0,
          Likes: 0,
          Mentions: 0,
          Recipients: 4,
          TotalOpened: 15,
          Clicks: 2,
          Unsubscribed: 0,
          Bounced: 0,
          UniqueOpened: 4,
          SpamComplaints: 0,
          date: '2023-07-17',
          campaign_id_helper: 'ff4027240fbc69c8d129ada5cece7bd7',
          sent_date: '2020-04-20T12:32:00.000Z',
        },
      ] as any[]);
    });

    const res = await report.report(account, dateRange, config);

    const returenedEmptyQuery = jest.spyOn(CampaignMonitorCampaignsReport.prototype, 'reportHelper');

    returenedEmptyQuery.mockImplementation(() => {
      return Promise.resolve([] as any[]);
    });

    console.log('logging res', res);
    expect(res).toBeDefined();
  });

  it('should get campaigns report with SentDate', async () => {
    setupMockReport(() => new DataResponse(data));

    const returnedEmptyQuery = jest.spyOn(CampaignMonitorCampaignsReport.prototype, 'reportHelper');

    returnedEmptyQuery.mockImplementation(() => {
      return Promise.resolve([] as any[]);
    });

    const res = await report.report(account, dateRange, config);

    console.log('logging res', res);
  });
});
