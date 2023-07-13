import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorAutomationsReport, CampaignMonitorAutomationsReportConfig} from './automations.report';
import fs from 'fs';
import path from 'path';

describe('CampaignMonitorAutomationsReport', () => {
  const account = {id: '123456'} as unknown as CampaignMonitorAccount;

  let report: CampaignMonitorAutomationsReport;
  let dateRange: DateRange;
  let config: CampaignMonitorAutomationsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorAutomationsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'automations', journey_id: '123456', client_id: '123456'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'automationsReport.json'))));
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
    new CampaignMonitorAutomationsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
