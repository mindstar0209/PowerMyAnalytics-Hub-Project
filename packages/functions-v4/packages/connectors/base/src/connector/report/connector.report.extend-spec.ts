import {ConnectorReport, LifetimeConnectorReport} from './connector.report';
import {DataResponse} from '../../data-response/data-response';
import {Connector} from '../connector';

export function testConnectorReport(connector: Connector, reporter: ConnectorReport, setup: CallableFunction) {
  describe('Extended connector report spec', () => {
    let report: DataResponse;
    beforeAll(async () => {
      setup();
      report = await reporter.report({} as any, {} as any, {} as any);
    });

    it('should not have id field', async () => {
      expect(report.data.every((datum: any) => !('id' in datum))).toBeTruthy();
    });

    it('should include dateColumns', async () => {
      const dateColumnsClone = Array.from(reporter.dateColumns);

      expect(dateColumnsClone.length).toBeGreaterThan(0);

      const defaultDateColumn = dateColumnsClone.shift() as any as string;
      expect(report.data.every((datum: any) => datum[defaultDateColumn] && new Date(datum[defaultDateColumn]))).toBeTruthy();
      expect(report.data.every((datum: any) => dateColumnsClone.every(dateColumn => !datum[dateColumn] || new Date(dateColumn)))).toBeTruthy();
    });

    it('should include join fields', async () => {
      const joinsFields = Object.values(reporter.joins).map(j => j.keys);

      for (const joinFields of joinsFields) {
        expect(report.data.every((datum: any) => joinFields.every(key => datum[key]))).toBeTruthy();
      }
    });

    it('should include other reports join fields', async () => {
      for (const otherReport of connector.reports) {
        if (reporter.type in otherReport.joins) {
          const joinFields = otherReport.joins[reporter.type].keys;
          expect(report.data.every((datum: any) => joinFields.every(key => datum[key]))).toBeTruthy();
        }
      }
    });

    if (reporter instanceof LifetimeConnectorReport) {
      it('should include snapshotDateColumn', async () => {
        expect(report.data.every((datum: any) => datum[reporter.snapshotDateColumn] && new Date(datum[reporter.snapshotDateColumn]))).toBeTruthy();
      });

      it('should include groupKeys', async () => {
        expect(report.data.every((datum: any) => reporter.groupKeys.every(key => datum[key]))).toBeTruthy();
      });
    }
  });
}
