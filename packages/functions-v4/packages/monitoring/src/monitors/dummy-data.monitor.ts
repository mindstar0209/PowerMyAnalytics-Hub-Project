import {Job, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Monitor} from './base.monitor';
import fetch from 'node-fetch';
import {v4 as uuid} from 'uuid';
import {functionsURL} from '@pma-functions/core/src/constants';
import {DummyValue, Schema, SchemaItem} from '@pma/shared/types/connector';
import {sql} from '@pma-functions/core/src/services';
import {FirebaseDatabase} from '@firebase/database-types';
import {flatArray} from '@pma-functions/shared/src/flat-array/flat-array';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class DummyDataMonitor extends Monitor {
  // Update dummy data for connector metrics in realtime database
  types = ['dummy'];

  metricAggregator: 'mean' | 'median' = 'mean';
  overwriteExistingDummy = false;
  rowsSampleSize = 20000;

  constructor(private rtdb: FirebaseDatabase) {
    super();
  }

  async getConnectorSchema(type: string): Promise<Schema> {
    const response = await fetch(`${functionsURL}connectors-${type.replace(/_/, '-')}-schema`);
    return response.json();
  }

  async monitor(task: Task): Promise<Task[]> {
    const {connectorType} = task.query as {connectorType: string};
    const logPrefix = `Monitor dummy data for connector '${connectorType}':`;
    console.log(`${logPrefix} Get schema`);
    const schema = await this.getConnectorSchema(connectorType);

    // Set actual DB tables for each field
    const schemaRaw = new ConnectorSchema(connectorType, this.rtdb, []);
    const schemaRawFields = await schemaRaw.columns();
    schema.forEach(field => {
      const fieldRaw = schemaRawFields.find(f => f.name === field.name);
      field.tables = fieldRaw ? fieldRaw.tables : [];
    });

    const metricsUpdated: Set<string> = new Set<string>();
    const metricsValues: Dictionary<number[]> = {};

    const tablesSet: Set<string> = new Set(flatArray(schema.map(s => s.tables)));
    const tables = Array.from(tablesSet).sort();

    for (const tableSuffix of tables) {
      const tableName = `${connectorType}_${tableSuffix}`;
      console.log(`${logPrefix} Table ${tableName}`);

      const metrics = this.getMetricsForTable(schema, tableSuffix);
      if (metrics.length === 0) {
        console.log(`${logPrefix} Table '${tableName}' has no metrics to update`);
        continue;
      }

      const rows = await this.sampleTableRows(tableName, metrics);

      for (const metric of metrics) {
        const dummyData = this.getDummyDataForMetric(metric, rows);

        if (!('mean' in dummyData)) {
          console.log(`${logPrefix} Table '${tableName}', metric '${metric.name}' had no sample values`);
          continue;
        }

        // When a metric is contained in multiple tables, prefer the largest value
        if (!(metric.name in metricsValues)) {
          metricsValues[metric.name] = [];
        }
        metricsValues[metric.name].push(dummyData.mean);

        if (dummyData.mean >= Math.max(...metricsValues[metric.name])) {
          await this.updateDummyData(connectorType, metric.name, dummyData);
          // console.log(`${logPrefix} Table '${tableName}', metric '${metric.name}' updated:`, dummyData);
          metricsUpdated.add(metric.name);
        }
      }
    }

    const metricsUpdatedList = Array.from(metricsUpdated).join(', ');
    console.log(`${logPrefix} Metrics updated: ${metricsUpdatedList}`);
    console.log(metricsValues);

    return [];
  }

  getMetricsForTable(schema: Schema, table: string) {
    // Get metrics in the table, excluding formula fields and optionally excluding fields that already have dummy data
    return schema.filter(
      field =>
        field.tables.includes(table) &&
        field.semantics &&
        field.semantics.conceptType === 'METRIC' &&
        ['NUMERIC', 'CURRENCY'].includes(field.semantics.semanticGroup || '') &&
        !field.formula &&
        (this.overwriteExistingDummy || (!this.overwriteExistingDummy && !('dummy' in field)))
    );
  }

  async sampleTableRows(tableName: string, metrics: Schema) {
    // Get random sample rows from the table
    const querySelectList = metrics
      .map(f => (f.requestColumn ? f.requestColumn : f.name))
      .filter(f => !f.toLocaleLowerCase().startsWith('dimension') && !f.toLocaleLowerCase().startsWith('metric')) // google_analytics
      .map(f => `a.\`${f}\``)
      .join(', ');

    const query = `SELECT @min := MIN(id), @max := MAX(id) FROM ${tableName};
      SELECT ${querySelectList} FROM ${tableName} AS a
      JOIN (
          SELECT FLOOR(@min + (@max - @min + 1) * RAND()) AS id
          FROM ${tableName}
          LIMIT ${this.rowsSampleSize}
        ) b on b.id = a.id
      LIMIT ${this.rowsSampleSize};`;

    const result = await sql.query(query);
    const [_, rows] = result; // Sample rows are contained in 2nd query in the batch
    console.log('Rows in sample:', rows.length);
    return rows;
  }

  getDummyDataForMetric(metric: SchemaItem, sampleRows: any[]): DummyValue {
    const values = sampleRows.map((row: any) => row[metric.name]).filter(Boolean);

    if (values.length === 0) {
      return {} as DummyValue;
    }

    return this.calculateDummyData(values);
  }

  calculateDummyData(values: number[]): any {
    // Median
    values.sort((a, b) => a - b);
    const medianIndex = Math.floor((values.length - 1) / 2);
    const median = values[medianIndex];

    // Mean
    const sum = values.reduce((accumulator: number, current: number) => accumulator + current, 0);
    const mean = sum / values.length;

    // Round value when all values in sample are integers
    let dummyValue = this.metricAggregator === 'mean' ? mean : median;
    let isRound = false;
    if (values.every((n: number) => Number.isInteger(n))) {
      dummyValue = Math.round(dummyValue);
      isRound = true;
    } else {
      dummyValue = Number(dummyValue.toFixed(2));
    }

    const dummyData = {mean: dummyValue, round: isRound};
    return dummyData;
  }

  async updateDummyData(connector: string, metricName: string, dummyData: any) {
    const path = `schema/${connector}/en/${metricName}/dummy`;
    await this.rtdb.ref().child(path).update(dummyData);
  }

  async listConnectors(): Promise<{type: string; apiType: string; logoName: string}[]> {
    const response = await fetch(`${functionsURL}http-connectors`);
    return response.json();
  }

  async periodicJobs(minute: number): Promise<Job[]> {
    const connectors = await this.listConnectors();
    const minuteConnectors = connectors
      .filter(({type, logoName}) => !logoName.includes('third_party') && type !== 'sql') // Filter out "3rd party" connectors
      .filter(({type, apiType}) => type === apiType)
      .filter((doc, i) => i % 60 === minute);

    return minuteConnectors.map(({type}) => {
      return {
        type: 'dummy',
        tracker: `dummy/${uuid()}`,
        query: {connectorType: type},
      };
    });
  }
}
