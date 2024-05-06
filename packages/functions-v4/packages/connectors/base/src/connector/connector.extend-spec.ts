import {Connector} from './connector';
import {ConnectorReport} from './report/connector.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

export function testConnector(context: {connector: Connector} & TestEnvironmentContext) {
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

  describe('Connector Schema', () => {
    // This was the case in v3. in v4 this is not allowed
    it('should not have connector name in custom schema tables', () => {
      const tables = flatArrayList(context.connector.customSchema.map(r => r.tables ?? []));
      expect(tables.every(t => !t.startsWith(context.connector.type))).toBeTruthy();
    });

    it('should not have wrong report name in custom schema tables', () => {
      const tables = flatArrayList(context.connector.customSchema.map(r => r.tables ?? []));
      const types = Array.from(new Set(tables));
      const reportTypes = context.connector.reports.map(r => r.type);
      for (const type of types) {
        expect(reportTypes).toContain(type);
      }
    });

    it('schema should work', async () => {
      const ref = context.database.ref('/schema/');
      const schema = context.connector.schema;
      jest.spyOn(schema, 'getMetadata').mockReturnValue(Promise.resolve([ref, {}]));

      const schemaItems = schema.columnsSchemaItems([]);
      schema.dateSchemaItems(schemaItems, 'date');
      await schema.internationalize(schemaItems, 'en');
    });
  });

  describe('Connector Reports', () => {
    it('should have unique report types', () => {
      const existingReports = context.connector.reports.map(r => r.type);

      expect(existingReports.length).toEqual(new Set(existingReports).size);
    });

    it('should have truthy isLive for fallbackReport', () => {
      const fallbackReport = context.connector.fallbackReport;

      if (fallbackReport) {
        expect(fallbackReport.isLive).toBeTruthy();
      }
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
