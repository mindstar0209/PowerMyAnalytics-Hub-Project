import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {OutbrainAccount} from '../../../outbrain.account';
import {OutbrainCampaignsReport} from './campaigns.report';
import {OutbrainAPIClient} from '../../../api/outbrain.api';
import fs from 'fs';
import path from 'path';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {OutbrainConnector} from '../outbrain.connector';
import {OutbrainReportDataConfig} from './_base.report';

describe('OutbrainCampaignsReport', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;

  let report: OutbrainCampaignsReport;
  let dateRange: DateRange;
  let config: OutbrainReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new OutbrainCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', marketer_id: '008f6230638b4aa8315225cad9f80734ac'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/campaignsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{marketer_id: '98765'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockOutbrainAPI {
      async campaigns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockOutbrainAPI() as unknown as OutbrainAPIClient;
    jest.spyOn(OutbrainAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'campaigns');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new OutbrainConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new OutbrainCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(config.marketer_id, 1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get campaigns report', async () => {
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.length).toEqual(6);
  });

  it('should get correct values destination url utm params', async () => {
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.data[0].utm).toHaveProperty('source');
    expect(res.data[1].destination_url).toEqual(null);
    expect(res.data[1].utm).toEqual({});
    expect(res.data[2].destination_url).toEqual('utm_medium=bild&utm_campaign=weihnachten_d&utm_term=dektop');
    expect(res.data[2].utm).toEqual({});
  });
});
