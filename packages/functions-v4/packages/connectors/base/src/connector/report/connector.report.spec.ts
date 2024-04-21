import {ConnectorReport, DateInvariantConnectorReport, LifetimeConnectorReport} from './connector.report';
import {ProviderAccountDocument} from "../../account.document";
import {DateRange} from "@pma/shared/interfaces/date-range";
import {ReportDataConfig} from "../reporter/connector.reporter";
import {DataResponse} from "../../data-response/data-response";

describe('Connector Report', () => {
  describe('datesConfig', () => {
    it('should not have config if only one date supplied', () => {
      class MockConnectorReport extends ConnectorReport {
        type = 'test';
        title = 'Test';
      }

      const config = new MockConnectorReport().datesConfig();
      expect(config).toBeNull();
    });

    it('should not have config if only one date supplied', () => {
      class MockConnectorReport extends ConnectorReport {
        type = 'test';
        dateColumns = ['a'];
      }

      const config = new MockConnectorReport().datesConfig();
      expect(config).toBeNull();
    });

    it('should have config if more than one date supplied', () => {
      class MockConnectorReport extends ConnectorReport {
        type = 'test';
        title = 'Test';

        dateColumns = ['a', 'b'];
      }

      const config = new MockConnectorReport().datesConfig();
      expect(config).toEqual({
        type: 'SELECT_SINGLE',
        displayName: 'Test Date',
        helpText: 'What date to go by when reporting Test',
        integrations: {ga: false},
        name: 'date_test',
        options: [
          {label: 'a', value: ''},
          {label: 'b', value: 'b'},
        ],
        parameterControl: {allowOverride: true},
      });
    });
  });

  describe('LifetimeConnectorReport', () => {
    it('should create', () => {
      class MockConnectorReport extends LifetimeConnectorReport {
        type = 'test';
        title = 'Test';

        groupKeys = ['b'];
      }

      const report = new MockConnectorReport();
      expect(report).toBeTruthy();
    });
  });

  describe('DateInvariantConnectorReport', () => {
    it('should create', () => {
      class MockConnectorReport extends DateInvariantConnectorReport {
        type = 'test';
        title = 'Test';
      }

      const report = new MockConnectorReport();
      expect(report).toBeTruthy();
    });
  });

  describe('sync data', () => {
    const account = {id: '123456'} as unknown as any;
    const dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    const config = {type: 'mock'};

    it('should return an array when report is an async generator', async () => {
      class MockConnectorReport extends DateInvariantConnectorReport {
        type = 'test';
        title = 'Test';

        async report(account: ProviderAccountDocument, dateRange: DateRange, config: ReportDataConfig): Promise<DataResponse> {
          const data: any = {data: 'mock'};

          async function* asyncIteratorFunc() {
            yield data.data;
          }

          return new DataResponse(asyncIteratorFunc());
        }
      }

      const report = new MockConnectorReport();
      const res = await report.syncData(account, dateRange, config);
      expect(Array.isArray(res)).toBeTruthy();
    });

    it('should return an array when report is an array', async () => {
      class MockConnectorReport extends DateInvariantConnectorReport {
        type = 'test';
        title = 'Test';

        async report(account: ProviderAccountDocument, dateRange: DateRange, config: ReportDataConfig): Promise<DataResponse> {
          const data: any = [{data: 'mock'}];

          return new DataResponse(data);
        }
      }

      const report = new MockConnectorReport();
      const res = await report.syncData(account, dateRange, config);
      expect(Array.isArray(res)).toBeTruthy();
    });
  });
});
