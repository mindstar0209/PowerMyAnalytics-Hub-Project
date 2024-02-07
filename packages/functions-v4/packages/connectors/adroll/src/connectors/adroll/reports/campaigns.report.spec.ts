import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollConnector} from '../adroll.connector';
import {AdRollCampaignsReport} from './campaigns.report';
import fs from 'fs';
import path from 'path';
import {AdRollAPIClient} from '../../../api/adroll.api';
import {AdRollAuth} from '../../../auth/adroll.auth';
import {AdRollInsightsReportConfig} from './_base.report';

describe('AdRollCampaignsReport', () => {
  let report: AdRollCampaignsReport;
  const account = {
    advertisables: [
      {eid: '123', name: '123-test', currency: 'ILS'},
      {eid: '456', name: '456-test', currency: 'CHF'},
    ],
  } as unknown as AdRollAccount;
  let dateRange: DateRange;
  let config: AdRollInsightsReportConfig;
  let reportSpy: jest.SpyInstance;
  let data: any[];

  beforeEach(() => {
    report = new AdRollCampaignsReport();
    dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', eid: '123456789'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/campaignsReport.json'))));
  });

  it('should get the correct report type', async () => {
    expect(report.type).toEqual('campaigns');
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{eid: '123'}, {eid: '456'}]);
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAdRollAPI {
      async campaignsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAdRollAPI() as unknown as AdRollAPIClient;
    jest.spyOn(AdRollAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'campaignsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AdRollConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new AdRollCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    const emptyReport = {
      advertisable: {
        byEID: {
          eid: 'YHFU3G2UI5DPBGQVB6KCN4',
          name: 'Thelaundress',
          campaigns: [],
        },
      },
    };
    setupMockReport(() => new DataResponse(emptyReport));
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should validate returned rows', async () => {
    setupMockReport(() => new DataResponse(data));
    const result = await report.report(account, dateRange, config);

    expect(result.length).toEqual(16);

    // Make sure that we flatten the array of arrays
    expect(result.data.every(d => !Array.isArray(d))).toEqual(true);

    // Make sure eid is defined on all rows (regression)
    expect(result.data.every(d => Boolean(d.eid))).toEqual(true);
  });
});
