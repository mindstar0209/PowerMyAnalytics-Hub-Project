import {Connector} from './connector';
import {ConnectorReport} from './report/connector.report';

export function testConnector(context: { connector: Connector }) {
  describe('Extended connector spec', () => {
    it('should create', () => {
      expect(context.connector).toBeTruthy();
    });

    it('Connector type should extend provider type before underscore', () => {
      const [providerType] = context.connector.type.split('_');
      expect(providerType).toEqual(context.connector.provider.type);
    });

    it('Connector type should not include more than one underscore', () => {
      const count = (context.connector.type.match(/_/g) || []).length;
      expect(count).toBeLessThanOrEqual(1);
    });
  });

  describe('Connector Reports', () => {
    it('should have unique report types', () => {
      const existingReports = context.connector.reports.map(r => r.type);

      expect(existingReports.length).toEqual((new Set(existingReports)).size);
    });
  });

  describe('Connector Joins', () => {
    it('should only join to existing reports', () => {
      const existingReports = context.connector.reports.map(r => r.type);

      for (const report of context.connector.reports) {
        const joinTypes = Object.keys(report.joins);
        expect(joinTypes).not.toContain(report.type);

        for (const joinType of joinTypes) {
          expect(existingReports).toContain(joinType);
        }
      }
    });

    it('joins should not be circular', () => {
      const {reports} = context.connector;
      const traverse = (to: string, path: Array<string>) => {
        try {
          expect(path).not.toContain(to);
        } catch (e) {
          throw new Error(`Detected a circular join between: ${path.join(' -> ')} -> ${to}`);
        }

        path.push(to);

        const report = reports.find(({type}) => type === to) as ConnectorReport;
        for (const join of Object.keys(report.joins)) {
          traverse(join, Array.from(path));
        }
      };

      for (const report of reports) {
        traverse(report.type, []);
      }
    });
  });
}
