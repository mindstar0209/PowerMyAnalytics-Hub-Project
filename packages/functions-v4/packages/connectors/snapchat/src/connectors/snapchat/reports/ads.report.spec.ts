import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatConnector} from '../snapchat.connector';
import {SnapchatAdsReport} from './ads.report';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {extractDataFromFile} from './util';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SnapchatReportDataConfig} from './_baseAdAccountsReport';

describe('SnapchatAdsReport', () => {
  const account = {id: '123456', adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  let report: SnapchatAdsReport;
  let reportSpy: jest.SpyInstance;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;

  beforeEach(() => {
    report = new SnapchatAdsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', ad_account: '123456'};
    data = new DataResponse(extractDataFromFile('test-assets/ads_Report.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async getAdsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as SnapchatAPIClient;
    jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getAdsReport');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new SnapchatConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new SnapchatAdsReport(),
    () => setupMockReport(() => new DataResponse(extractDataFromFile('test-assets/ads_Report.json'))),
    undefined,
    {type: 'ads', ad_account: '123456'}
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

  it('should get expected data report', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(entity.ad_id).toEqual('906dbbe9-4812-417a-a09e-96d84fd93007');
    expect(entity.ad_name).toEqual('Awareness');
  });

  it('should contain review status reason', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].review_status_reasons).toEqual('some reason other reason');
  });

  it('should not contain extra fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: DataResponse) => {
      expect(row).not.toHaveProperty('id');
      expect(row).not.toHaveProperty('name');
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
