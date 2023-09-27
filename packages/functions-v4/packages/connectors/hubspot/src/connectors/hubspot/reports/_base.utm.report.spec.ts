import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubspotBaseUtmContentReport} from './_base.utm.report';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

class MockHubspotBaseUtmContentReport extends HubspotBaseUtmContentReport {
  type = 'utm_campaign';
  utmType = 'campaign';
}

describe('HubspotBaseUtmContentReport', () => {
  const account = {id: '123456', scopes: []} as unknown as HubspotAccount;

  let report: HubspotBaseUtmContentReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockHubspotBaseUtmContentReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'utm_campaign'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/utm.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async getUtmReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getUtmReport');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MockHubspotBaseUtmContentReport(),
    () => setupMockReport(() => data),
    'createdate',
    {type: 'utm_campaign', page: 0}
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

  it('should get an customObjectsReport', async () => {
    function setupMockReport(func: CallableFunction) {
      class MockHubspotAPI {
        async customObjectsReport(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
      jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
      reportSpy = jest.spyOn(api, 'customObjectsReport');

      return reportSpy;
    }

    setupMockReport(() => new DataResponse({customObjects: []}));

    const res = await report.report(
      {
        ...account,
        customObjects: {
          utm_campaign: {
            id: '123',
            name: 'mock',
            searchableProperties: ['mock'],
            properties: [
              {
                type: 'mock_type',
                name: 'mock_name',
                label: 'mock_label',
                description: 'mock_description',
              },
            ],
          },
        },
      },
      dateRange,
      config
    );

    expect(res).toEqual(new DataResponse({customObjects: []}));
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({breakdowns: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const utmData = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(utmData.date).toEqual(toShortISO(dateRange.start));
    expect(utmData.utm_campaign).toEqual('direct');
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const utmData = res.data[0];

    expect(utmData).not.toContain('breakdown');
  });
});
