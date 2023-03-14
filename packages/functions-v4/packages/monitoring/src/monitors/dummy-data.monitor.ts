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

export class DummyDataMonitor extends Monitor {
  // Update dummy data for connector metrics in realtime database
  types = ['dummy'];

  metricSum = 'sum';
  metricLength = 'length';
  metricIsRound = 'isRound';
  // We are only using mean value for now, if you want to use median, add the following and implement in the code
  // metricAggregator: 'mean' | 'median' = 'mean';
  metricAggregator = 'mean';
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

  async extractData(data: Dictionary[]) {
    // Expand attribution fields
    return data.map(datum => {
      for (const field of Object.keys(datum)) {
        if (field.endsWith('_raw')) {
          const prefix = field.substring(0, field.length - '_raw'.length);
          const expanded: any = JSON.parse(datum[field]);
          if (expanded !== null) {
            Object.entries(expanded).forEach(([key, values]: [string, any]) => {
              // facebook ads
              const cleanKey = key.replace('offsite_conversion.custom.', '').replace(/\./g, '__');
              const fieldKey = `${prefix}_${cleanKey}`;
              datum[fieldKey] = values.inline || values.value;
            });
          }
          // Remove auxiliary fields
          delete datum[field];
        }
      }

      return datum;
    });
  }

  async *sampleTableRows(tableName: string, metrics: Schema): AsyncGenerator<Promise<any>> {
    const auxFields: Set<string> = new Set<string>();

    // Add auxiliary fields for dependencies
    for (const field of metrics) {
      if (field.dependencies) {
        field.dependencies.forEach(d => auxFields.add(d));
      }
    }

    // Get random sample rows from the table
    let querySelectList = metrics
      .filter(f => !f.dependencies)
      .map(f => (f.requestColumn ? f.requestColumn : f.name))
      .filter(f => !f.toLocaleLowerCase().startsWith('dimension') && !f.toLocaleLowerCase().startsWith('metric')) // google_analytics
      .map(f => `a.\`${f}\``)
      .join(', ');

    // Add auxiliary fields
    if (auxFields.size > 0) {
      const queryAuxFieldList = Array.from(auxFields)
        .map(f => `a.\`${f}\``)
        .join(', ');
      if (querySelectList.length > 0) {
        querySelectList = querySelectList + ', ' + queryAuxFieldList;
      } else {
        querySelectList = queryAuxFieldList;
      }
    }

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
      // Extract the data which holds json objects
      yield await this.extractData(datum);
    }
    console.log('Rows in sample:', resultLength);
  }

  async getDummyDataForMetrics(
    metrics: SchemaItem[],
    sampleRows: AsyncGenerator<any>
  ): Promise<Dictionary<DummyValue>> {
    const metricValues: Dictionary<Dictionary<any>> = {};
    const dummyValues: Dictionary<DummyValue> = {};

    for await (const row of sampleRows) {
      for (const metric of metrics) {
        if (!(metric.name in metricValues)) {
          metricValues[metric.name] = {
            [this.metricSum]: 0,
            [this.metricLength]: 0,
            [this.metricIsRound]: true,
          };
        }

        const val = row[metric.name];
        if (Boolean(val)) {
          if (!Number.isInteger(val)) {
            metricValues[metric.name][this.metricIsRound] = false;
          }
          metricValues[metric.name][this.metricSum] += val;
          metricValues[metric.name][this.metricLength]++;
        }
      }
    }

    for (const key of Object.keys(metricValues)) {
      dummyValues[key] = {} as DummyValue;
      if (metricValues[key][this.metricLength] !== 0) {
        dummyValues[key] = this.calculateDummyData(metricValues[key]);
      }
      delete metricValues[key];
    }

    return dummyValues;
  }

  // At this moment we are not using the median value
  // If we need it, we should hold bucket on the metricValues
  // which will hold how many values we had from each value and then calculate the median
  calculateDummyData(values: Dictionary<any>): any {
    console.log('Start calculateDummyData');
    // Mean
    const mean = values[this.metricSum] / values[this.metricLength];
    let dummyValue;

    // Round value when all values in sample are integers
    if (values[this.metricIsRound]) {
      dummyValue = Math.round(mean);
    } else {
      dummyValue = Number(mean.toFixed(2));
    }

    const dummyData = {mean: dummyValue, round: values[this.metricIsRound]};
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
