import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatConnector} from '../snapchat.connector';
import {SnapchatAdsquadsReport} from './adsquads.report';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {extractDataFromFile} from './util';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SnapchatReportDataConfig} from './_baseAdAccountsReport';

describe('SnapchatAdsquadsReport', () => {
  const account = {id: '123456', adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  let report: SnapchatAdsquadsReport;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new SnapchatAdsquadsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'adsquad', ad_account: '123456'};
    data = new DataResponse(extractDataFromFile('test-assets/adsquads_Report.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async adsquadsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as SnapchatAPIClient;
    jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'adsquadsReport');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new SnapchatConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new SnapchatAdsquadsReport(),
    () => setupMockReport(() => new DataResponse(extractDataFromFile('test-assets/adsquads_Report.json'))),
    undefined,
    {type: 'adsquads', ad_account: '123456'}
  );

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, ad_account: 'meowmewo'};

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('should get the correct queries', () => {
    const queries = report.queries(account);

    expect(queries).toEqual([{ad_account: '123456'}, {ad_account: '7890'}]);
  });

  it('empty account should get empty queries', () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should return expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const adsquad = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(adsquad.ad_squad_id).toEqual('d4517339-7574-464c-9e09-2583bc07a77f');
    expect(adsquad.ad_squad_name).toEqual('Collection Ad, United States, All Genders, 22+');
    expect(adsquad.ad_squad_status).toEqual('ACTIVE');
    expect(adsquad.daily_budget).toEqual(20);
    expect(adsquad.bid).toEqual(1000000);
  });

  it('should not contain extra fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: DataResponse) => {
      expect(row).not.toHaveProperty('id');
      expect(row).not.toHaveProperty('name');
      expect(row).not.toHaveProperty('status');
      expect(row).not.toHaveProperty('daily_budget_micro');
      expect(row).not.toHaveProperty('bid_micro');
    });
  });

  it('should not contain targeting', async () => {
    const reportSpyOn = setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    expect(reportSpyOn).toHaveBeenCalledWith(undefined, '123456');
    res.data.forEach((row: DataResponse) => {
      expect(row).not.toHaveProperty('targeting');
    });
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: '1000'});

    expect(reportSpyOn).toHaveBeenCalledWith('1000', '123456');
    expect(res).toEqual(new DataResponse([], extras));
  });
});
