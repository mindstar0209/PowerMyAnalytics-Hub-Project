import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotFormsReport} from './forms.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('HubspotFormsReport', () => {
  const account = {id: '123456', scopes: []} as unknown as HubspotAccount;

  let report: HubspotFormsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotFormsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'forms'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/forms.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async getForms(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getForms');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotFormsReport(),
    () => setupMockReport(() => data),
    undefined,
    {type: 'forms'}
  );

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);

    const query = queries[0];

    expect(query.account_id).toEqual('123456');
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({breakdowns: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const form = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(form.date).toEqual('2021-04-27');
    expect(form.form_id).toEqual('c13c4a76-bfa5-43bc-9dd8-9ccb1a98538e');
  });

  it('should get additional data', async () => {
    function setupMockReport(func: CallableFunction, secondFunc: CallableFunction, thirdFunc: CallableFunction) {
      class MockHubspotAPI {
        async getForms(...args: any[]) {
          return func(...args);
        }

        async getFormsDimensions(...args: any[]) {
          return secondFunc(...args);
        }

        async getFormReq(...args: any[]) {
          return thirdFunc(...args);
        }
      }

      const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
      jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
      reportSpy = jest.spyOn(api, 'getForms');

      return reportSpy;
    }

    setupMockReport(
      () => data,
      () =>
        new DataResponse([
          {
            guid: 'c13c4a76-bfa5-43bc-9dd8-9ccb1a98538e',
            name: 'Example Form 2',
            formType: 'HUBSPOT',
          },
          {
            guid: '26260908-4cbc-4cc2-8991-12f38b03cfea',
            name: 'Example Form Name',
            formType: 'EXTERNAL',
          },
        ]),
      () => new DataResponse([])
    );

    const res = await report.report(
      {
        ...account,
        scopes: ['forms'],
      },
      dateRange,
      {...config, fields: ['form_name', 'form_type']}
    );
    const form = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(form.date).toEqual('2021-04-27');
    expect(form.form_id).toEqual('c13c4a76-bfa5-43bc-9dd8-9ccb1a98538e');
    expect(form.form_name).toEqual('Example Form 2');
    expect(form.form_type).toEqual('HUBSPOT');
  });
});
