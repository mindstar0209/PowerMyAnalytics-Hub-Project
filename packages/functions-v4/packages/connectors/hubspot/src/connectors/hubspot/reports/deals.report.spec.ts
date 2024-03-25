import {
  DataResponse,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotDealsReport} from './deals.report';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';
import {equallySplitTime} from '@pma-functions/shared/src/split-date-range/split-date-range';

describe('HubspotDealsReport', () => {
  const account = {
    id: '123456',
    scopes: [],
    dealOwners: {abc: 'mockDealOwner'},
    customproperties: {deals: [{name: 'dealsId'}]},
  } as unknown as HubspotAccount;

  let report: HubspotDealsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotDealsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/deals.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async searchByType(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'searchByType');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new HubspotDealsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'createdate',
    {page: 0}
  );

  it('should get the correct queries', () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {account_id: '123456', filter: 'created'},
      {account_id: '123456', filter: 'modified'},
    ]);
  });

  it('should get the correct report queries', () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([
      {account_id: '123456', filter: 'created'},
      {account_id: '123456', filter: 'modified'},
    ]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({results: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({results: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('deals', {page: 1000}, dateRange, expect.any(Array));

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should contain fallback for createdate', async () => {
    setupMockReport(
      () =>
        new DataResponse({
          results: data.results.map((row: any) => ({
            ...row,
            properties: {
              ...row.properties,
              createdate: '',
              hs_createdate: '2019-01-18T13:54:45.106Z',
            },
          })),
        })
    );

    const res = await report.report(account, dateRange, config);
    const deal = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(deal.createdate).toEqual('2019-01-18T13:54:45.106Z');
  });

  it('extras should be DateSplitComplexResponse', async () => {
    const extras = equallySplitTime(dateRange).map((dr: DateRange) => new DateSplitComplexResponse(dr.start, dr.end));
    setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const deal = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(deal.date).toEqual('2018-06-06T10:23:52.011Z');
    expect(deal.createdate).toEqual('2018-06-06T10:23:52.011Z');
    expect(deal.deal_hs_object_id).toEqual('306588814');
    expect(deal.hs_closed_amount_in_home_currency).toEqual(37);
    expect(deal.hubspot_owner).toEqual('mockDealOwner');
    expect(deal.pipeline).toEqual('default');
    expect(deal.dealstage).toEqual('closedwon');
    expect(deal.hs_manual_forecast_category).toEqual('Closed won');
    expect(deal.hs_is_closed).toBeFalsy();
  });

  it('should use label from deal stages', async () => {
    account.dealStages = {
      123: {
        label: 'test',
        stages: {
          345: 'test_stage',
        },
      },
    };
    data.results[0].properties.pipeline = '123';
    data.results[0].properties.dealstage = '345';
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const deal = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(deal.pipeline).toEqual('test');
    expect(deal.dealstage).toEqual('test_stage');
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    const deal = res.data[0];

    expect(deal).not.toHaveProperty('hs_createdate');
    expect(deal).not.toHaveProperty('hs_object_id');
  });
});
