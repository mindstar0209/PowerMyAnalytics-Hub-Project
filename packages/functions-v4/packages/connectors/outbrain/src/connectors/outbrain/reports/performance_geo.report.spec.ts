import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {OutbrainAccount} from '../../../outbrain.account';
import {OutbrainConnector} from '../outbrain.connector';
import {OutbrainPerformanceGeoReport} from './performance_geo.report';
import {OutbrainCampaignsReportConfig} from './_base.report';
import path from 'path';
import fs from 'fs';
import {OutbrainAPIClient} from '../../../api/outbrain.api';
import {OutbrainAuth} from '../../../auth/outbrain.auth';

describe('OutbrainPerformanceGeoReport', () => {
  const account = {id: '123456'} as unknown as OutbrainAccount;

  let report: OutbrainPerformanceGeoReport;
  let dateRange: DateRange;
  let config: OutbrainCampaignsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new OutbrainPerformanceGeoReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'performance_geo', marketer_id: '008f6230638b4aa8315225cad9f80734ac'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performance_geo.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockOutbrainAPI {
      async performance(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockOutbrainAPI() as unknown as OutbrainAPIClient;
    jest.spyOn(OutbrainAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'performance');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new OutbrainConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new OutbrainPerformanceGeoReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(
      () =>
        new DataResponse({
          campaignResults: [],
        })
    );

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get performance_geo report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performance_geo = await report.report(account, dateRange, config);

    expect(performance_geo.data[0]).not.toHaveProperty('conversionMetrics');
    expect(performance_geo.data[0]['custom']).not.toBe('');
    expect(performance_geo.data[0].region_code).toEqual('ZH');
    expect(performance_geo.data[0].region_name).toEqual('Zuid Holland');
    expect(performance_geo.data[0].country_code).toEqual('NL');
    expect(performance_geo.data[0].country_name).toEqual('Netherlands');
    expect(performance_geo.data[0].campaign_id).toEqual('0035d1e7f0e48625dc656737fefdb2ac82');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
