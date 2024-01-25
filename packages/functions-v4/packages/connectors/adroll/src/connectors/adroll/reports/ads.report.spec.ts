import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollConnector} from '../adroll.connector';
import {AdRollAdsReport} from './ads.report';
import {AdRollAPIClient} from '../../../api/adroll.api';
import {AdRollAuth} from '../../../auth/adroll.auth';
import * as fs from 'fs';
import path from 'path';
import {AdRollInsightsReportConfig} from './_base.report';

describe('AdRollAdsReport', () => {
  let report: AdRollAdsReport;
  const account = {
    advertisables: [
      {eid: '123456789', name: 'Testy', currency: 'USD'},
      {eid: '987654321', name: 'Testing', currency: 'ILS'},
    ],
  } as unknown as AdRollAccount;
  let dateRange: DateRange;
  let config: AdRollInsightsReportConfig;
  let reportSpy: jest.SpyInstance;
  let data: any[];

  beforeEach(() => {
    report = new AdRollAdsReport();
    dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-29')};
    config = {type: 'ads', eid: '123456789'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/adsReport.json'))));
  });

  it('should get the correct report type', async () => {
    expect(report.type).toEqual('ads');
  });

  it('should get correct queries', async () => {
    const request = report.queries(account as any);

    expect(request).toEqual([{eid: '123456789'}, {eid: '987654321'}]);
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  describe('Testing MockAdsReport implementation', () => {
    function setupMockReport(func: CallableFunction) {
      class MockAdRollAPI {
        async adsReport(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockAdRollAPI() as unknown as AdRollAPIClient;
      jest.spyOn(AdRollAuth, 'getClient').mockImplementation(() => api);

      reportSpy = jest.spyOn(api, 'adsReport');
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
      new AdRollAdsReport(),
      () => setupMockReport(() => new DataResponse(data))
    );

    it('should get an empty report', async () => {
      const emptyResponse = {
        advertisable: {
          byEID: {
            eid: 'YHFU3G2UI5DPBGQVB6KCN4',
            name: 'Thelaundress',
            campaigns: [],
          },
        },
      };

      setupMockReport(() => new DataResponse(emptyResponse));
      const res = await report.report(account, dateRange, config);

      expect(res).toEqual(new DataResponse([]));
    });

    it('should check number of particular rows in data', async () => {
      setupMockReport(() => new DataResponse(data));
      const result = await report.report(account, dateRange, config);

      expect(result.length).toEqual(298);

      // Make sure that we flatten the array of arrays
      expect(result.data.every(d => !Array.isArray(d))).toEqual(true);
    });
  });
});
