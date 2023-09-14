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
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
        campaigns: ['ff4027240fbc69c8d129ada5cece7bd7'],
      },
    ],
  } as CampaignMonitorAccount;

  const config = {
    type: 'campaigns',
    campaign_id: 'ff4027240fbc69c8d129ada5cece7bd7',
    client_id: '6a15598527185158b2690e852073291a',
  } as CampaignMonitorCampaignsReportConfig;

  let report: CampaignMonitorCampaignsReport;
  let dateRange: DateRange;

  let data: any[];
  let campaignRowsData: any[];
  let getCampaignsData: any[];

  beforeEach(() => {
    report = new CampaignMonitorCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};

    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaignsReport.json'))));
    campaignRowsData = JSON.parse(
      String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaignRowsData.json')))
    );
    getCampaignsData = JSON.parse(
      String(fs.readFileSync(path.join(__dirname, 'test-assets', 'getCampaignsData.json')))
    );
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {
        campaign_id: 'ff4027240fbc69c8d129ada5cece7bd7',
        client_id: '6a15598527185158b2690e852073291a',
      },
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockCampaignMonitorAPI {
      async getCampaigns(...args: any[]) {
        return func(...args);
      }

      async getCampaignsSync(...args: any[]) {
        return getCampaignsData;
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);

    const resWithoutSentDate = jest.spyOn(CampaignMonitorAPIClient.prototype, 'getCampaigns');
    resWithoutSentDate.mockImplementation(() => {
      return Promise.resolve(new DataResponse(data));
    });

    const emptyCampaignRaws = jest.spyOn(CampaignMonitorCampaignsReport.prototype, 'getCampaignRows');
    emptyCampaignRaws.mockImplementation(() => {
      return Promise.resolve(campaignRowsData as any[]);
    });

    const helperInfoData = jest.spyOn(CampaignMonitorAPIClient.prototype, 'getCampaignsSync');
    helperInfoData.mockImplementation(() => {
      return Promise.resolve(new DataResponse(getCampaignsData));
    });

    return jest.spyOn(api, 'getCampaigns');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CampaignMonitorConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new CampaignMonitorCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    config
  );

  it('should get campaigns report', async () => {
    setupMockReport(() => new DataResponse(data));

    const campaign = await report.report(account, dateRange, config);

    expect(campaign).toBeDefined();
    expect(campaign.data).toBeDefined();
    expect(campaign.data[0].date).toBeInstanceOf(Date);
    expect(campaign.data[0].campaign_id_helper).toBeDefined();
    expect(campaign.data[0].sent_date).toEqual(campaignRowsData[0].sent_date);

    expect(campaign.data[0]).not.toContain('WebVersionURL');
    expect(campaign.data[0]).not.toContain('WebVersionTextURL');
  });

  it('report should work', async () => {
    setupMockReport(() => new DataResponse(data));

    const emptyCampaignRaws = jest.spyOn(CampaignMonitorCampaignsReport.prototype, 'getCampaignRows');
    emptyCampaignRaws.mockImplementation(() => {
      return Promise.resolve([] as any[]);
    });

    const campaign = await report.report(account, dateRange, config);

    expect(campaign).toBeDefined();
    expect(campaign.data[0].sent_date).toBeDefined();
  });
});
