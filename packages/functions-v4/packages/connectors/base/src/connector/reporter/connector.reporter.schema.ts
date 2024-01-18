import {DateRange} from '@pma/shared/interfaces/date-range';
import {Schema, SchemaItem} from '@pma/shared/types/connector';
import {ConnectorReport} from '../report/connector.report';
import * as httpErrors from 'http-errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ReportFilter} from '@pma/shared/types/filter/filter';

export interface ReportParams {
  dateRange: DateRange;
  fields: Set<string>;
  config: any;
  filters?: ReportFilter;
  options: {
    internal?: boolean;
    ignoreUsage?: boolean;
    live?: boolean;
    aggregate?: boolean;
    compress?: boolean;
    orderBy?: string;
    descending?: boolean;
    limit?: number;
  };
}

export class ConnectorReporterSchema {
  schemaMap: Dictionary<SchemaItem> = {};

  reportSchema!: Schema; // Fields for the current report
  requestSchema!: Schema; // Fields that we can request from the connector

  constructor(private schema: Schema) {
    for (const item of schema) {
      this.schemaMap[item.name] = item;
    }
  }

  *filtersFields(filters?: any, reportFilters?: any) {
    for (const f of [filters, reportFilters]) {
      if (f?.conditionGroups) {
        // ReportFilter
        for (const cg of f.conditionGroups) {
          yield* cg.conditions.map((c: any) => c.field);
        }
      } else if (f?.conditions) {
        // ReportFilterLegacy
        yield* f.conditions.map((c: any) => c.field);
      }
    }
  }

  addDependencies(field: string, fields: Set<string>) {
    if (!(field in this.schemaMap)) {
      return;
    }

    const item = this.schemaMap[field];

    const dependencies = new Set(item.dependencies || []);
    if (item.formula) {
      // Not every "word" found in a formula is necessarily a field
      for (const potentialField of item.formula.split(/[^a-zA-Z0-9_]/g)) {
        dependencies.add(potentialField);
      }
    }

    const dependencyItems = this.schema.filter(c => dependencies.has(c.name));
    for (const d of dependencyItems) {
      if (!fields.has(d.name)) {
        fields.add(d.name);
        this.addDependencies(d.name, fields);
      }
    }
  }

  init(params: ReportParams, report?: ConnectorReport) {
    const fields = new Set(params.fields);

    const reportFilters = report ? report.filters(params.config) : undefined;
    for (const field of this.filtersFields(params.filters, reportFilters)) {
      fields.add(field);
    }

    for (const f of fields) {
      this.addDependencies(f, fields);
    }

    // Init report schema with the requested report fields
    const reportSchema = this.schema.filter(c => fields.has(c.name));

    // Check for deprecated fields
    if (reportSchema.length < params.fields.size) {
      const fields = new Set(params.fields);
      reportSchema.forEach(c => fields.delete(c.name));
      throw new httpErrors.BadRequest(
        `Requested fields "${[...fields].join('", "')}" not found, and were probably deprecated.`
      );
    }

    this.reportSchema = reportSchema;
    this.requestSchema = reportSchema.filter(c => c.requestColumn);
  }
}
