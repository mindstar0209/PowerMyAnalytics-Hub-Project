import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorCampaignsReport, CampaignMonitorCampaignsReportConfig} from './campaigns.report';
import fs from 'fs';
import path from 'path';

describe('CampaignMonitorCampaignsReport', () => {
  const account = {id: '123456'} as unknown as CampaignMonitorAccount;

  let report: CampaignMonitorCampaignsReport;
  let dateRange: DateRange;
  let config: CampaignMonitorCampaignsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', campaign_id: '123456', client_id: '123456'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaignsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    // TODO: setup a mock response, spyOn the request or API method
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CampaignMonitorConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new CampaignMonitorCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
