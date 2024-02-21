import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollConnector} from '../adroll.connector';
import {AdRollAdvertisablesReport} from './advertisables.report';
import * as fs from 'fs';
import path from 'path';
import {AdRollAPIClient} from '../../../api/adroll.api';
import {AdRollAuth} from '../../../auth/adroll.auth';
import {AdRollInsightsReportConfig} from './_base.report';

describe('AdRollAdvertisablesReport', () => {
  let report: AdRollAdvertisablesReport;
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
    report = new AdRollAdvertisablesReport();
    dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    config = {type: 'advertisables', eid: '123456789'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/advertisablesReport.json'))));
  });

  it('should get correct report type', async () => {
    expect(report.type).toEqual('advertisables');
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{eid: '123'}, {eid: '456'}]);
    expect(queries.length).toEqual(2);
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAdRollAPI {
      async advertisablesReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAdRollAPI() as unknown as AdRollAPIClient;
    jest.spyOn(AdRollAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'advertisablesReport');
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
    new AdRollAdvertisablesReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    const emptyReport = {
      advertisable: {
        byEID: {
          eid: 'YHFU3G2UI5DPBGQVB6KCN4',
          name: 'Thelaundress',
          metrics: {
            byDate: [],
          },
        },
      },
    };
    setupMockReport(() => new DataResponse(emptyReport));
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should validate data for one row', async () => {
    setupMockReport(() => new DataResponse(data));
    const result = await report.report(account, dateRange, config);

    expect(result.length).toEqual(2);
    const datum = result.data[0];
    expect(datum.date).toEqual('2022-04-25');
    expect(datum.eid).toEqual('YHFU3G2UI5DPBGQVB6KCN4');
    expect(datum.name).toEqual('Thelaundress');
  });
});
