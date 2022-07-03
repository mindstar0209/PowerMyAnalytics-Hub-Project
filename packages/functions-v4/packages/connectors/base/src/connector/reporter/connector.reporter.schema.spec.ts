import {ConnectorReporterSchema, ReportParams} from './connector.reporter.schema';
import {SchemaItem} from '@pma/shared/types/connector';
import {ConnectorReport} from '../report/connector.report';
import {ReportDataConfig, ReportFilters} from './connector.reporter';

describe('ConnectorReporterSchema', () => {
  it('should return a subset of schema fields', () => {
    const crs = new ConnectorReporterSchema([{name: 'a'} as SchemaItem, {name: 'b'} as SchemaItem]);

    const requestSchema = crs.init({fields: new Set(['a'])} as ReportParams);
    expect(requestSchema).toEqual([{name: 'a'}]);
  });

  it('should return a subset of schema fields indicated in filter', () => {
    const crs = new ConnectorReporterSchema([
      {name: 'a'} as SchemaItem,
      {name: 'b'} as SchemaItem,
      {name: 'c'} as SchemaItem,
    ]);

    const params = {
      fields: new Set(['a']),
      filters: {conditions: [{field: 'b', operator: '=', value: 0}]},
    };
    const requestSchema = crs.init(params as ReportParams);
    expect(requestSchema).toEqual([{name: 'a'}, {name: 'b'}]);
  });

  it('should return a subset of schema fields indicated in report filter', () => {
    const crs = new ConnectorReporterSchema([
      {name: 'a'} as SchemaItem,
      {name: 'b'} as SchemaItem,
      {name: 'c'} as SchemaItem,
    ]);

    class MockReport extends ConnectorReport {
      type = 'mock';

      filters(config: ReportDataConfig): ReportFilters {
        return {
          conditions: [{field: 'b', operator: '=', value: 0}],
          behaviorAndOr: 'and',
          behaviorIncludeExclude: 'include',
        };
      }
    }

    const params = {fields: new Set(['a'])};
    const requestSchema = crs.init(params as ReportParams, new MockReport());
    expect(requestSchema).toEqual([{name: 'a'}, {name: 'b'}]);
  });

  it('should return a subset of schema fields indicated by formula', () => {
    const crs = new ConnectorReporterSchema([
      {name: 'a', formula: 'SUM(b)'} as SchemaItem,
      {name: 'b'} as SchemaItem,
      {name: 'c'} as SchemaItem,
    ]);

    const params = {fields: new Set(['a'])};
    const requestSchema = crs.init(params as ReportParams);
    expect(requestSchema.map(s => s.name)).toEqual(['a', 'b']);
  });

  it('should return a subset of schema fields indicated by dependncies', () => {
    const crs = new ConnectorReporterSchema([
      {name: 'a', dependencies: ['b']} as SchemaItem,
      {name: 'b', dependencies: ['c']} as SchemaItem,
      {name: 'c'} as SchemaItem,
      {name: 'd'} as SchemaItem,
    ]);

    const params = {fields: new Set(['a'])};
    const requestSchema = crs.init(params as ReportParams);
    expect(requestSchema.map(s => s.name)).toEqual(['a', 'b', 'c']);
  });

  it('should raise exception when asking for non-existent fields', () => {
    const crs = new ConnectorReporterSchema([
      {name: 'a'} as SchemaItem,
      {name: 'b'} as SchemaItem,
      {name: 'c'} as SchemaItem,
    ]);

    const params = {fields: new Set(['a', 'd'])};
    const requestSchema = () => crs.init(params as ReportParams);
    expect(requestSchema).toThrow('Requested fields "d" not found, and were probably deprecated.');
  });
});
