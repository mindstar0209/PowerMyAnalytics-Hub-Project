import {Job, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Monitor} from './base.monitor';
import fetch from 'node-fetch';
import {v4 as uuid} from 'uuid';
import {functionsURL} from '@pma-functions/core/src/constants';
import {DummyValue, Schema, SchemaItem} from '@pma/shared/types/connector';
import {sql} from '@pma-functions/core/src/services';
import {FirebaseDatabase} from '@firebase/database-types';
import {flatArray} from '@pma-functions/shared/src/flat-array/flat-array';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as functions from 'firebase-functions';
import {
  asyncGeneratorToArray,
  filterAsyncGenerator,
  mapAsyncGenerator,
} from '@pma-functions/shared/src/generator/generator';

// Setup new log
if (process.env.NODE_ENV === 'production') {
  console.log = functions.logger.log;
  console.warn = functions.logger.warn;
  console.error = functions.logger.error;
  console.info = functions.logger.info;
  console.debug = functions.logger.debug;
}
logConsoleMemory();

function currentTotalMemory() {
  if ('gc' in global) {
    (global as any).gc();
  }
  const usage = process.memoryUsage();
  const val = usage.heapTotal;
  return Math.round((val / 1024 / 1024) * 100) / 100 + 'MB';
}

function logConsoleMemory() {
  for (const f of ['log', 'debug', 'info', 'warn', 'error']) {
    const log = (console as any)[f];
    (console as any)[f] = (...args: any[]) => {
      log(new Date().toString(), currentTotalMemory() + ':', ...args);
    };
  }
  console.log();
}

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
      const dummyData = await this.getDummyDataForMetrics(metrics, rows);

      for (const key of Object.keys(dummyData)) {
        const data = dummyData[key];
        console.log('data', data);
        if (!('mean' in data)) {
          console.log(`${logPrefix} Table '${tableName}', metric '${key}' had no sample values`);
          continue;
        }

        // When a metric is contained in multiple tables, prefer the largest value
        if (!(key in metricsValues)) {
          metricsValues[key] = [];
        }
        metricsValues[key].push(data.mean);

        if (data.mean >= Math.max(...metricsValues[key])) {
          await this.updateDummyData(connectorType, key, data);
          console.log(`${logPrefix} Table '${tableName}', metric '${key}' updated:`, data);
          metricsUpdated.add(key);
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
        (field.dbTables ?? field.tables).includes(table) &&
        field.semantics &&
        field.semantics.conceptType === 'METRIC' &&
        ['NUMERIC', 'CURRENCY'].includes(field.semantics.semanticGroup || '') &&
        !field.formula &&
        (this.overwriteExistingDummy || (!this.overwriteExistingDummy && !('dummy' in field)))
    );
  }

  async *sampleTableRows(tableName: string, metrics: Schema): AsyncGenerator<Promise<any>> {
    //async sampleTableRows(tableName: string, metrics: Schema) {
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

    const results = await sql.streamQuery(query);
    let resultLength = 0;
    let firstItem = true;
    for await (const datum of results) {
      if (firstItem) {
        // Sample rows are contained in 2nd query in the batch
        firstItem = false;
        continue;
      }
      resultLength++;
      yield datum;
    }
    console.log('Rows in sample:', resultLength);
  }

  async getDummyDataForMetric(metric: SchemaItem, sampleRows: AsyncGenerator<any>): Promise<DummyValue> {
    const values = filterAsyncGenerator(
      mapAsyncGenerator(sampleRows, (row: any) => row[metric.name]),
      (d: any) => Boolean(d)
    );

    console.log('getDummyDataForMetric before to array');
    const arrayValues = await asyncGeneratorToArray(values);
    console.log('getDummyDataForMetric after to array');
    if (arrayValues.length === 0) {
      return {} as DummyValue;
    }

    return this.calculateDummyData(arrayValues);
  }

  async getDummyDataForMetrics(
    metrics: SchemaItem[],
    sampleRows: AsyncGenerator<any>
  ): Promise<Dictionary<DummyValue>> {
    const metricValues: Dictionary<any[]> = {};
    const dummyValues: Dictionary<DummyValue> = {};

    for await (const row of sampleRows) {
      for (const metric of metrics) {
        if (!(metric.name in metricValues)) {
          metricValues[metric.name] = [];
        }

        const val = row[metric.name];
        if (Boolean(val)) {
          metricValues[metric.name].push(val);
        }
      }
    }

    for (const key of Object.keys(metricValues)) {
      dummyValues[key] = {} as DummyValue;
      if (!(metricValues[key].length === 0)) {
        dummyValues[key] = this.calculateDummyData(metricValues[key]);
      }
      delete metricValues[key];
    }

    return dummyValues;
  }

  calculateDummyData(values: number[]): any {
    console.log('Start calculateDummyData');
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
    console.log('Done calculateDummyData');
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
