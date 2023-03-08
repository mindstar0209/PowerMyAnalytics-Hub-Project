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
import {flatten} from '@pma/shared/utils/flatten/flatten';
import {dmaName2Code} from '@pma-functions/shared/src/dma/dma';
import {isRedundant} from '@pma/shared/utils/is-redundent/is-redundant';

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
        (field.dbTables ?? field.tables).includes(table) &&
        field.semantics &&
        field.semantics.conceptType === 'METRIC' &&
        ['NUMERIC', 'CURRENCY'].includes(field.semantics.semanticGroup || '') &&
        !field.formula &&
        (this.overwriteExistingDummy || (!this.overwriteExistingDummy && !('dummy' in field)))
    );
  }

  formatData(data: any[], schema: Schema): any[] {
    const uniqueFieldNames = new Set(schema.map(f => f.name));

    // Filter out the response for smaller payload
    return data.map((d, i) => {
      const newObj = flatten(d);
      Object.keys(newObj).forEach(k => {
        if (k.indexOf('.') > -1) {
          newObj[k.split('.').join('__')] = newObj[k];
          delete newObj[k];
        }
      });

      const newD: Dictionary = {};
      uniqueFieldNames.forEach(c => (newD[c] = isRedundant(newObj[c]) ? null : newObj[c]));

      // Treat types correctly
      schema.forEach(f => {
        if (typeof newD[f.name] === 'string' && f.dataType === 'NUMBER') {
          newD[f.name] = Number(newD[f.name].replace(',', ''));
        }
        if (typeof newD[f.name] === 'number' && f.dataType === 'STRING') {
          newD[f.name] = String(newD[f.name]);
        }
        if (f.dataType === 'BOOLEAN' && !newD[f.name]) {
          newD[f.name] = false;
        }
        if (f.dataType === 'STRING' && newD[f.name] === null) {
          newD[f.name] = '';
        }
        if (
          f.semantics &&
          f.semantics.semanticGroup === 'DATETIME' &&
          f.semantics.semanticType !== 'YEAR_MONTH' &&
          f.semantics.semanticType !== 'MONTH'
        ) {
          newD[f.name] =
            newD[f.name] && newD[f.name] !== 'null'
              ? // is date or string of a timestamp
                isNaN(newD[f.name])
                ? new Date(newD[f.name]).toISOString()
                : new Date(Number(newD[f.name])).toISOString()
              : null;
        }

        if (f.semantics && f.semantics.semanticType === 'METRO_CODE') {
          if (!newD[f.name]) {
            const fullFieldName = f.name.split('_');
            fullFieldName.pop();
            newD[f.name] = newObj[fullFieldName.join('_')];
          }

          newD[f.name] = String(dmaName2Code(newD[f.name] || '0'));
        }
      });

      // Clean memory to not duplicate the object
      delete data[i];
      return newD;
    });
  }

  async extractData(data: Dictionary[]) {
    // Expand attribution fields
    return data.map(datum => {
      for (const field of Object.keys(datum)) {
        if (field.endsWith('_raw')) {
          const prefix = field.substring(0, field.length - '_raw'.length);
          const expanded: any = JSON.parse(datum[field]);
          if (expanded === null) {
            continue;
          }
          Object.entries(expanded).forEach(([key, values]: [string, any]) => {
            // facebook ads
            const cleanKey = key.replace('offsite_conversion.custom.', '').replace(/\./g, '__');
            const fieldKey = `${prefix}_${cleanKey}`;
            datum[fieldKey] = values.inline || values.value;
            console.log('typeof datum[fieldKey]', typeof datum[fieldKey]);
          });
        }
      }

      return datum;
    });
  }

  async sampleTableRows(tableName: string, metrics: Schema) {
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

    const result = await sql.query(query);
    let [, rows] = result; // Sample rows are contained in 2nd query in the batch

    // Extract the data which holds json objects
    rows = await this.extractData(rows);
    rows = this.formatData(rows as any[], metrics);

    // Remove auxiliary fields
    if (auxFields.size > 0) {
      for (const row in rows) {
        for (const f of auxFields) {
          delete rows[row][f];
        }
      }
    }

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
