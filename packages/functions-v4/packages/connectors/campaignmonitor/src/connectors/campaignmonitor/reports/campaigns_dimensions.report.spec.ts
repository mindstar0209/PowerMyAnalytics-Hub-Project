import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorCampaignsDimensionsReport} from './campaigns_dimensions.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig} from './_base_dimensions.report';

describe('CampaignMonitorCampaignsDimensionsReport', () => {
  const account = {
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
      },
    ],
  } as CampaignMonitorAccount;

  let report: CampaignMonitorCampaignsDimensionsReport;
  let dateRange: DateRange;
  const config = {
    type: 'campaigns_dimensions',
    client_id: '6a15598527185158b2690e852073291a',
  } as CampaignMonitorBaseDimensionsConfig;
  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorCampaignsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaignsDimensionsReport.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockCampaignMonitorAPI {
      async getCampaigns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'getCampaigns');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CampaignMonitorConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new CampaignMonitorCampaignsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    config
  );

  it('should get campaigns dimensions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const campaignsDimensions = await report.report(account, dateRange, config);

    expect(campaignsDimensions.data[0].campaign_id).toBe('ff4027240fbc69c8d129ada5cece7bd7');
    expect(campaignsDimensions.data[0].campaign_name).toBe('My First Campaign');
    expect(campaignsDimensions.data[0].sent_date).toBe('2020-04-20 15:32:00');
    expect(campaignsDimensions.data[0].subject).toBe('My First Campaign');
    expect(campaignsDimensions.data[0].WebVersionURL).toBe(
      'http://createsend.com/t/t-36B64ACD135708B02540EF23F30FEDED'
    );
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1});

    expect(reportSpyOn).toHaveBeenCalledWith('6a15598527185158b2690e852073291a', {
      sentFromDate: '2021-04-27',
      sentToDate: '2022-09-14',
      page: 1,
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
