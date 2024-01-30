import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollConnector} from '../adroll.connector';
import {AdRollDomainReport} from './domain.report';
import fs from 'fs';
import path from 'path';
import {AdRollAPIClient} from '../../../api/adroll.api';
import {AdRollAuth} from '../../../auth/adroll.auth';
import {AdRollInsightsReportConfig} from './_base.report';

describe('AdRollDomainReport', () => {
  let report: AdRollDomainReport;
  const account = {
    advertisables: [
      {eid: '123456', name: '123-test', currency: 'ILS'},
      {eid: '456789', name: '456-test', currency: 'CHF'},
    ],
  } as unknown as AdRollAccount;
  let dateRange: DateRange;
  let config: AdRollInsightsReportConfig;
  let reportSpy: jest.SpyInstance;
  let data: any[];

  beforeEach(() => {
    report = new AdRollDomainReport();
    dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    config = {type: 'domain', eid: '123456789'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/domainReport.json'))));
  });

  it('should get the correct report type', async () => {
    expect(report.type).toEqual('domain');
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);
    const reportQueries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
    expect(reportQueries).toEqual([{eid: '123456'}, {eid: '456789'}]);
  });

  it('empty account should get empty queries', async () => {
    const queries = report.queries({} as any);
    const reportQueries = report.reportQueries({} as any);

    expect(queries).toEqual([]);
    expect(reportQueries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAdRollAPI {
      async domainReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAdRollAPI() as unknown as AdRollAPIClient;
    jest.spyOn(AdRollAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'domainReport');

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
    new AdRollDomainReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    const emptyReport = {
      advertisable: {
        byEID: {
          metrics: {
            byDomain: [],
          },
        },
      },
    };
    setupMockReport(() => new DataResponse(emptyReport));
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get one domain', async () => {
    const emptyReport = {
      advertisable: {
        byEID: {
          metrics: {
            byDomain: [
              {
                domain: 'test.com',
                summary: {a: 123},
              },
            ],
          },
        },
      },
    };
    setupMockReport(() => new DataResponse(emptyReport));
    const result = await report.report(account, dateRange, config);

    expect(result.data).toEqual([{domain: 'test.com', a: 123, eid: '123456789'}]);
  });
});
