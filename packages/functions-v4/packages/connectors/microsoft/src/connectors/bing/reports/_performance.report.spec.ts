import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {BingPerformanceReport, BingPerformanceReportConfig} from './_performance.report';
import {MicrosoftAccount} from '../../../microsoft.account';
import {MicrosoftAPIClient} from '../../../api/microsoft.api';
import {MicrosoftAuth} from '../../../auth/microsoft.auth';
import {BingConnector} from '../bing.connector';

class MockBingPerformanceReport extends BingPerformanceReport {
  type = 'mock';

  reportType = 'Mock';
  requiredFields = ['Clicks'];
  supportedFields = ['Clicks', 'Impressions'];
}

describe('BingPerformanceReport', () => {
  const account = {
    id: '123456',
    activeAccounts: [{Id: '123456', Name: 'Test Advertiser', currency: 'ILS'}],
  } as unknown as MicrosoftAccount;

  let report: BingPerformanceReport;
  let dateRange: DateRange;
  let config: BingPerformanceReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockBingPerformanceReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'analytics', account: '123456'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([{account: '123456'}]);
  });

  describe('report', () => {
    function setupMockReport(func: CallableFunction) {
      class MockMicrosoftAPIClient {
        async generateReport(...args: any[]) {
          return new AsyncDataResponse({reportId: '123'});
        }

        async getReportInfo(...args: any[]) {
          return {Status: 'Success', ReportDownloadUrl: '123'};
        }

        async downloadReport(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockMicrosoftAPIClient() as unknown as MicrosoftAPIClient;
      jest.spyOn(MicrosoftAuth, 'getClient').mockImplementation(() => api);

      reportSpy = jest.spyOn(api, 'downloadReport');
      return reportSpy;
    }

    const testEnvironment = setupFirebaseTestEnvironment();
    testConnectorReport(
      account,
      new BingConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      ),
      new MockBingPerformanceReport(),
      () => setupMockReport(() => new DataResponse(data))
    );

    it('report should get async report reference', async () => {
      setupMockReport(() => []);

      const res = await report.report(account, dateRange, config);

      expect(res).toEqual(new AsyncDataResponse({reportId: '123'}));
    });
  });

  describe('asyncReportStatus', () => {
    function setupMockReport(func: CallableFunction) {
      class MockMicrosoftAPIClient {
        async getReportInfo(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockMicrosoftAPIClient() as unknown as MicrosoftAPIClient;
      jest.spyOn(MicrosoftAuth, 'getClient').mockImplementation(() => api);

      reportSpy = jest.spyOn(api, 'getReportInfo');
      return reportSpy;
    }

    it('should return "false" if info report status is "Pending"', async () => {
      setupMockReport(() => ({Status: 'Pending'}));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(false);
    });

    it('should return the report info if its status is "Success"', async () => {
      const info = {Status: 'Success', ReportDownloadUrl: '123'};
      setupMockReport(() => info);

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(info);
    });

    it('should retry the entire report if report info is "Error"', async () => {
      setupMockReport(() => ({Status: 'Error'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');
      await expect(statusPromise).rejects.toThrow(new TryAgainSoonResetAuxiliaryError('Report failed'));
    });
  });

  describe('asyncReportData', () => {
    function setupMockReport(data: any[]) {
      class MockMicrosoftAPIClient {
        async downloadReport(...args: any[]) {
          return new DataResponse(data);
        }
      }

      const api = new MockMicrosoftAPIClient() as unknown as MicrosoftAPIClient;
      jest.spyOn(MicrosoftAuth, 'getClient').mockImplementation(() => api);

      reportSpy = jest.spyOn(api, 'downloadReport');
      return reportSpy;
    }

    it('should create an empty report when there is no data', async () => {
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        ReportDownloadUrl: '',
        Status: 'Success',
      });
      expect(res).toEqual(new DataResponse([]));
    });

    for (const urlName of ['DestinationUrl', 'FinalUrl']) {
      it(`should attach utm parameters based on ${urlName}`, async () => {
        const datum = {
          [urlName]:
            'https://www.example.com?utm_source=bing&utm_medium=cpc&utm_campaign=bing-campaign&utm_content=bing-ad',
        };
        setupMockReport([{...datum}]);
        const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
          ReportDownloadUrl: '123',
          Status: 'Success',
        });
        expect(res).toEqual(
          new DataResponse([
            {
              ...datum,
              DestinationUrl_utm_source: 'bing',
              DestinationUrl_utm_medium: 'cpc',
              DestinationUrl_utm_campaign: 'bing-campaign',
              DestinationUrl_utm_content: 'bing-ad',
              DestinationUrl_utm_term: null,
            },
          ])
        );
      });
    }
  });
});
