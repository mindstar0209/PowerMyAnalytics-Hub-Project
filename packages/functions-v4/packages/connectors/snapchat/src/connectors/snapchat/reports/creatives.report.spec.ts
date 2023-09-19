import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatConnector} from '../snapchat.connector';
import {SnapchatCreativesReport} from './creatives.report';
import {SnapchatReportDataConfig} from './_baseAdAccountsReport';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {extractDataFromFile} from './util';

describe('SnapchatCreativesReport', () => {
  const account = {id: '123456', adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  let report: SnapchatCreativesReport;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new SnapchatCreativesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'creatives', ad_account: '123456'};
    data = new DataResponse(extractDataFromFile('test-assets/creatives_Report.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async getCreativesReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as SnapchatAPIClient;
    jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getCreativesReport');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new SnapchatConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new SnapchatCreativesReport(),
    () => setupMockReport(() => new DataResponse(extractDataFromFile('test-assets/creatives_Report.json'))),
    'undefined',
    {type: 'creatives', ad_account: '123456'}
  );

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, ad_account: 'meowmewo'};

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account);

    expect(queries).toEqual([{ad_account: '123456'}, {ad_account: '7890'}]);
  });

  it('empty account should get empty queries', async () => {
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
    const creative = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);

    expect(creative.creative_id).toEqual('6065acbf-e96b-4158-8703-97bb03abd86f');
    expect(creative.creative_name).toEqual('Awareness');
  });

  it('should return expected web_view_properties', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const creative = res.data[0];
    const utm = creative.utm;

    expect(utm.source).toEqual('snapchat');
    expect(utm.medium).toEqual('cpc');
    expect(utm.campaign).toEqual('Awareness');
    expect(utm.content).toEqual('mock_content');
    expect(utm.term).toEqual('mock_term');
  });

  it('should not contain extra fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: any) => {
      expect(row).not.toHaveProperty('id');
      expect(row).not.toHaveProperty('name');
      expect(row).not.toHaveProperty('composite_properties');
      expect(row).not.toHaveProperty('web_view_properties');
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
