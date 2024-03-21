import {ConfigItem} from '../../../../shared/types/connector';
import {ExportError} from '../../utils/errors/errors';
import {DataImporter} from '../base/base.importer';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {GoogleAPIClient} from './google.helper';
import {googleAuthenticationConfig} from './google.config';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {dayTime, toShortISO, toShortISOFromUnhyphenated} from '../../../../shared/utils/date/date';
import {wait} from '../../../../shared/utils/wait/wait';
import {Parser as JSONParser} from 'json2csv';
import {accountsService} from '../../services';
import {uniq} from 'lodash';
import * as fs from 'fs';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {ReportResponse} from '../base/report/base.report';

const os = require('os');
const {BigQuery} = require('@google-cloud/bigquery');

interface BigQueryTableReference {
  projectId: string;
  datasetId: string;
  tableId: string;
}

interface BigQueryTable {
  kind: string;
  id: string;
  tableReference: BigQueryTableReference;
  friendlyName: string;
  type: string;
  creationTime: string;
}

export class GoogleBigQueryDestination extends DataImporter<GoogleAccount, GoogleOAuthProvider> {
  title = 'Google BigQuery';
  supportLink =
    ' | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/how-to-export-to-bigquery-or-ftp';

  useRestAPI = true; // Use REST API or Node client library
  client = new GoogleAPIClient(googleAuthenticationConfig.api.bigQuery.main);

  addDateToReport = false;

  constructor() {
    super('google_bigquery', new GoogleOAuthProvider());
  }

  async runRequest(
    account: GoogleAccount,
    requestFunction: CallableFunction
  ): Promise<{account: GoogleAccount; results: any}> {
    // Verify account token and update if necessary
    if (this.provider.isTokenExpired({token: account.token})) {
      const accountSnapshot = await accountsService.accountRef(`google-${account.id}`).get();
      account = await this.provider.getAccount(accountSnapshot);
    }

    return {account, results: await requestFunction(account)};
  }

  async getProjects(account: GoogleAccount): Promise<any[]> {
    let res;
    try {
      res = await this.client.request('projects', account.token);
    } catch (e) {
      throw new Error('Failed to fetch Google Cloud projects for account ' + account.name + this.supportLink);
    }

    return res.projects || [];
  }

  async getDatasets(projectId: string, account: GoogleAccount): Promise<any[]> {
    let res;
    try {
      res = await this.client.request(`projects/${projectId}/datasets`, account.token);
    } catch (e) {
      console.log(e);
      throw new Error('Failed to fetch BigQuery datasets for Google Cloud project ' + projectId + this.supportLink);
    }

    return res.datasets || [];
  }

  async getTables(projectId: string, datasetId: string, account: GoogleAccount): Promise<BigQueryTable[]> {
    let res;
    const maxResults = 1000; // Results per page

    try {
      res = await this.client.request(
        `projects/${projectId}/datasets/${datasetId}/tables?maxResults=${maxResults}`,
        account.token
      );
    } catch (e) {
      throw new Error('Failed to fetch tables in BigQuery dataset ' + projectId + ':' + datasetId);
    }

    return res.tables || [];
  }

  async verifyProject(projectId: string, account: GoogleAccount): Promise<void> {
    const projects = await this.getProjects(account);
    if (!projects.find(p => p.id === projectId)) {
      throw new Error('Account does not have access to BigQuery project ' + projectId + this.supportLink);
    }
  }

  async verifyDataset(projectId: string, datasetId: string, account: GoogleAccount): Promise<void> {
    const datasets = await this.getDatasets(projectId, account);
    const datasetTarget = [projectId, datasetId].join(':');
    if (!datasets.find(d => d.id === datasetTarget)) {
      throw new Error('Account does not have access to BigQuery dataset ' + datasetTarget + this.supportLink);
    }
  }

  async tableGet(projectId: string, datasetId: string, tableId: string, account: GoogleAccount): Promise<any> {
    let isTokenValid = true;

    if (this.useRestAPI) {
      // This method can return information about an existing table even though it is not yet available for streaming inserts
      try {
        const result = await this.client.request(
          `projects/${projectId}/datasets/${datasetId}/tables/${tableId}`,
          account.token,
          null
        );
        return {metadata: result, exists: true, isTokenValid};
      } catch (e) {
        // Handle expiration of Google account token during export
        if (e.message.indexOf('Request had invalid authentication credentials') > -1) {
          isTokenValid = false;
        }

        return {metadata: {error: e.message}, exists: false, isTokenValid};
      }
    } else {
      const bigquery = new BigQuery({
        projectId: projectId,
        token: account.token,
      });

      const dataset = bigquery.dataset(datasetId);
      const [table] = await dataset.table(tableId).get();
      const [exists] = await table.exists();
      return {metadata: table.metadata, exists: exists, isTokenValid};
    }
  }

  async tableGetRows(projectId: string, datasetId: string, tableId: string, account: GoogleAccount): Promise<any> {
    if (this.useRestAPI) {
      try {
        const result = await this.client.request(
          `projects/${projectId}/datasets/${datasetId}/tables/${tableId}/data?startIndex=0&maxResults=2`,
          account.token,
          null
        );
        return result;
      } catch (e) {
        throw new Error('Function tableGetRows() exception ' + e.message);
      }
    } else {
      throw new Error('Function tableGetRows() is not implemented with BigQuery client library.');
    }
  }

  async tableDelete(projectId: string, datasetId: string, tableId: string, account: GoogleAccount): Promise<void> {
    if (this.useRestAPI) {
      console.log('Table delete:', projectId, datasetId, tableId);
      await this.client.request(
        `projects/${projectId}/datasets/${datasetId}/tables/${tableId}`,
        account.token,
        null,
        'DELETE'
      );
    } else {
      const bigquery = new BigQuery({
        projectId: projectId,
        token: account.token,
      });

      await bigquery.dataset(datasetId).table(tableId).delete();
    }
  }

  async tableCleanup(
    tablesData: Dictionary<any>,
    existingTables: BigQueryTable[],
    projectId: string,
    datasetId: string,
    account: GoogleAccount
  ): Promise<BigQueryTable[]> {
    // Clean up unwanted daily tables in the date range of the report.
    // This is necessary when the report was previously sharded into daily tables and now is sharded into monthly tables
    const regexIsMonthly = new RegExp(/.*\d{6}01$/); // Table names end with '_YYYYMMDD'
    const regexTableName = new RegExp(/(.*)(_\d{6})\d{2}$/);

    if (Object.keys(tablesData).length === 0) {
      return existingTables;
    }

    const tableNames = Object.keys(tablesData);
    const tableNameMatches = tableNames[0].match(regexTableName);
    const tableNamePrefix = tableNameMatches && tableNameMatches?.length > 0 ? tableNameMatches[1] : ''; // Table name without the date suffix
    const tableDatasetPrefix = projectId + ':' + datasetId + '.';

    // The report is sharded into monthly tables if all table names end with day "01"
    const isShardMonthly = tableNames.length > 1 && tableNames.findIndex(t => t.match(regexIsMonthly) === null) === -1;
    console.log('Table cleanup, is sharded monthly:', isShardMonthly, tableDatasetPrefix, tableNamePrefix);

    if (isShardMonthly) {
      // Get unique year-month patterns in the date range of the report to delete
      const reportYearMonths = tableNames.map(t => {
        const matches = t.match(regexTableName);
        if (matches) {
          return matches[2];
        }
        return '';
      });

      const reportYearMonthPatterns = uniq(reportYearMonths).filter(r => r !== '');
      console.log('Table cleanup, delete tables matching patterns:', reportYearMonthPatterns);
      const regexMonthPatterns = new RegExp(reportYearMonthPatterns.join('|'));

      // Delete existing tables matching the year-month patterns
      const existingTablesDeleted: string[] = [];
      for (const table of existingTables) {
        if (
          table.id.indexOf(tableDatasetPrefix) > -1 &&
          table.id.indexOf(tableNamePrefix) > -1 &&
          regexMonthPatterns.test(table.id)
        ) {
          // Delete unwanted daily table
          existingTablesDeleted.push(table.id);
          await this.tableDelete(projectId, datasetId, table.id.replace(tableDatasetPrefix, ''), account);
        }
      }
      existingTables = existingTables.filter(t => !existingTablesDeleted.includes(t.id));
    }

    return existingTables;
  }

  async tableCreate(projectId: string, datasetId: string, body: any, account: GoogleAccount): Promise<any> {
    if (this.useRestAPI) {
      console.log('Table create:', projectId, datasetId, body.friendlyName);
      const result = await this.client.request(
        `projects/${projectId}/datasets/${datasetId}/tables`,
        account.token,
        body,
        'POST'
      );
      // console.log('Table create result:', result);
      return result;
    } else {
      const bigquery = new BigQuery({
        projectId: projectId,
        token: account.token,
      });

      const [table] = await bigquery.dataset(datasetId).createTable(body.tableReference.tableId, {schema: body.schema});
      return table.id;
    }
  }

  async tableInsertData(
    projectId: string,
    datasetId: string,
    tableId: string,
    body: any,
    account: GoogleAccount
  ): Promise<any> {
    const errors = [];
    console.log('Table insert data rows:', projectId, datasetId, tableId, body.rows.length);

    // Insert data using streaming or by loading from local file
    // Streamed data can take up to 90 minutes to become available for copy operations, or as a data source in Data Studio
    const useStreamingInsert = projectId === 'power-my-analytics' ? false : true;

    if (useStreamingInsert) {
      if (this.useRestAPI) {
        const result = await this.client.request(
          `projects/${projectId}/datasets/${datasetId}/tables/${tableId}/insertAll`,
          account.token,
          body,
          'POST'
        );
        // console.log('Table insert data result:', result);

        // Handle error when BigQuery erroneously says the table is "not found"
        if (result.error && result.error.code === 404) {
          errors.push(result.error.message);
        }

        // Handle row insert errors
        if (result.insertErrors && result.insertErrors.length > 0 && result.insertErrors[0].errors.length > 0) {
          // Log first insert error
          const error = result.insertErrors[0].errors[0].message;
          errors.push('Insert error: ' + error);
          console.log('Insert error:', error, result.insertErrors[0].errors);
        }
      } else {
        const bigquery = new BigQuery({
          projectId: projectId,
          token: account.token,
        });

        try {
          await bigquery
            .dataset(datasetId)
            .table(tableId)
            .insert(body.rows.map((r: any) => r.json));
        } catch (e) {
          console.error(JSON.stringify(e, null, 2));
          errors.push('Insert error');
        }
      }
    } else {
      // Insert table data from local files using the BigQuery client
      try {
        // Write data to local file
        const tempDirectory = os.tmpdir();
        const filename = tempDirectory + '/' + [projectId, datasetId, tableId].join('_') + '.csv';
        console.log('Table insert data from file:', filename);

        const dataCsv = body.rows.map((r: any) => r.json);
        const json2csvParser = new JSONParser({fields: Object.keys(dataCsv[0]), header: false});
        const csv = json2csvParser.parse(dataCsv);
        const utf8 = Buffer.from(csv).toString('utf8');
        fs.writeFileSync(filename, utf8);

        // Load data into table
        const bigquery = new BigQuery({
          projectId: projectId,
          token: account.token,
        });

        // allow_quoted_newlines was added due to issue #3898
        const [job] = await bigquery.dataset(datasetId).table(tableId).load(filename, {allow_quoted_newlines: true});

        console.log('Table insert data from file success:', filename, job.id);
      } catch (e) {
        console.error(e);
        let error = 'Table insert error: ' + e.message;
        if (error.indexOf('bigquery.jobs.create') !== -1) {
          error =
            error +
            ' | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/how-to-export-to-bigquery-or-ftp#Grant_Required_Roles_and_Permissions';
        }
        errors.push(error);
      }
    }

    return errors;
  }

  async testClientLibrary(account: GoogleAccount): Promise<any> {
    try {
      const bigquery = new BigQuery({
        projectId: 'power-my-analytics',
        token: account.token,
      });

      // Queries the U.S. given names dataset for the state of Texas.
      const query = `SELECT name, SUM(number) as total
        FROM \`bigquery-public-data.usa_names.usa_1910_current\`
        WHERE name = 'William'
        GROUP BY name;`;

      // For all options, see https://cloud.google.com/bigquery/docs/reference/rest/v2/jobs/query
      const options = {
        query: query,
      };

      // Run the query as a job
      const [job] = await bigquery.createQueryJob(options);
      console.log(`Job ${job.id} started.`);

      // Wait for the query to finish
      const [rows] = await job.getQueryResults();

      // Print the results
      console.log('Rows:');
      rows.forEach((row: any) => console.log(row));
    } catch (e) {
      console.log('Client library exception:', e);
    }
  }

  async testTableCreate(account: GoogleAccount, tableName: string): Promise<any> {
    const tableDefinition = {
      kind: 'bigquery#table',
      friendlyName: 'Test',
      description: 'Test',
      tableReference: {
        projectId: 'power-my-analytics',
        datasetId: 'sheets',
        tableId: tableName, // The ID must contain only letters (a-z, A-Z), numbers (0-9), or underscores (_)
      },
      schema: {
        fields: [
          {
            name: 'a',
            type: 'STRING',
          },
          {
            name: 'b',
            type: 'STRING',
          },
          {
            name: 'c',
            type: 'DATETIME',
          },
        ],
      },
    };

    await this.tableCreate('power-my-analytics', 'sheets', tableDefinition, account);
  }

  async testTableInsertData(account: GoogleAccount, tableName: string): Promise<any> {
    const tableData = {
      skipInvalidRows: false,
      ignoreUnknownValues: false,
      rows: [
        {
          json: {
            a: '1aaaaa',
            b: '1bbbbb',
            c: '2021-12-01T00:00:00.000',
          },
        },
        {
          json: {
            a: '2aaaaa',
            b: '2bbbbb',
            c: '2021-12-02T00:00:00.000',
          },
        },
      ],
    };

    await this.tableInsertData('power-my-analytics', 'sheets', tableName, tableData, account);
  }

  async testTableDelete(account: GoogleAccount, tableName: string): Promise<any> {
    await this.tableDelete('power-my-analytics', 'sheets', tableName, account);
  }

  async testTableGet(account: GoogleAccount, tableName: string): Promise<any> {
    const results = await this.tableGet('power-my-analytics', 'sheets', tableName, account);
    console.log('Table get:', results.metadata, results.exists);
  }

  async accountConfig(account: GoogleAccount): Promise<ConfigItem[]> {
    // Verify required scopes
    // https://www.googleapis.com/auth/bigquery	View and manage your data in Google BigQuery
    // https://www.googleapis.com/auth/bigquery.insertdata Insert data into Google BigQuery
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    // Get BigQuery datasets in all projects associated with the account
    const projectDatasets: any[] = [];

    const projects = await this.getProjects(account);
    if (projects.length > 0) {
      await Promise.all(
        projects.map(async (project: any) => {
          const datasets = await this.getDatasets(project.id, account);
          for (const dataset of datasets) {
            projectDatasets.push(dataset.id);
          }
        })
      );
    }

    return [
      {
        type: 'SELECT_SINGLE',
        name: 'dataset',
        displayName: 'Dataset',
        helpText:
          'Select the dataset to contain the exported data. If no datasets are listed, first create a dataset and ensure you have permission to write to it.',
        options: projectDatasets.map(d => ({label: d, value: d})),
      },
      {
        type: 'TEXTINPUT',
        name: 'table',
        displayName: 'Table name prefix',
        helpText: 'Provide the table name prefix, containing only letters, numbers, or underscores',
      },
    ];
  }

  chunkDataIntoTables(
    schema: any[],
    data: any[],
    report: any,
    tableNamePrefix: string,
    connector?: string
  ): Dictionary<any> {
    // Define table(s) to contain the report data
    const tables: Dictionary<any> = {};
    const dateFields = ['date', 'DATE', 'date_actual', 'TimePeriod', 'Day', 'day'];

    // Ensure dates have a hyphenated format for BigQuery
    if (data.length > 0) {
      schema.forEach((field: any) => {
        const dataType = this.getFieldTypeBigQuery(field, data, false, connector);

        if (dataType === 'DATETIME') {
          if (data[0][field.name] && data[0][field.name].length === 8) {
            data.forEach(row => {
              row[field.name] = toShortISOFromUnhyphenated(row[field.name]);
            });
          }
        }
      });
    }

    // If report includes a date field then chunk data into multiple tables by date. Otherwise, export data in 1 table.
    const reportDateFields = report.fields.filter((field: string) => dateFields.includes(field));
    const reportDateFieldFirst = reportDateFields.length > 0 ? reportDateFields[0] : null;
    const reportTime = new Date(report.dateRange.dateEnd).getTime() - new Date(report.dateRange.dateStart).getTime();
    console.log('Report data range:', report.dateRange.dateStart, report.dateRange.dateEnd, reportTime / dayTime);

    if (reportDateFieldFirst) {
      // Chunk data by date, appending the date to the table name for BigQuery sharding, using suffix of the form '_YYYYMMDD'
      data.forEach((d: any) => {
        // Define a table for each day or for each month when the date range is larger
        if (d[reportDateFieldFirst]) {
          // Handle null date values
          const date = toShortISO(d[reportDateFieldFirst]);

          const tableNameDate = this.getTableNameForDate(date, reportTime);
          const tableName =
            this.cleanReportName(tableNamePrefix) + '_' + this.cleanReportName(report.name) + '_' + tableNameDate;

          if (!(tableName in tables)) {
            tables[tableName] = [];
          }

          tables[tableName].push(d);
        }
      });
    } else {
      // Define a single table without a date in the table name.
      const tableName = this.cleanReportName(tableNamePrefix) + '_' + this.cleanReportName(report.name);
      tables[tableName] = data;
    }

    console.log('Export tables:', reportDateFieldFirst, Object.keys(tables));
    return tables;
  }

  getTableNameForDate(dateString: string, reportTime: number) {
    const dateStringNoDashes = dateString.replace(/-/g, '');

    // If the report date range spans more than X days, then create monthly tables instead of daily tables
    if (reportTime > dayTime * 90) {
      return dateStringNoDashes.substr(0, 6) + '01';
    }

    return dateStringNoDashes;
  }

  cleanReportName(name: string): string {
    const nameBq = name.replace(/[^a-zA-Z0-9]/g, '_'); // BigQuery only allows letters, numbers and underscores in table names
    return nameBq.replace(/[_]+/g, '_');
  }

  getFieldTypeBigQuery(field: any, data: any[], isCheckDecimal = true, connector?: string) {
    // Get appropriate BigQuery data type:
    //
    // INT64       Numeric values without fractional components
    // FLOAT64     Approximate numeric values with fractional components
    // NUMERIC     Exact numeric values with fractional components
    // BIGNUMERIC  Exact numeric values with fractional components
    // BOOL        TRUE or FALSE (case-insensitive)
    // STRING      Variable-length character (Unicode) data
    // BYTES       Variable-length binary data
    // DATE        A logical calendar date
    // DATETIME    A year, month, day, hour, minute, second, and subsecond
    // TIME        A time, independent of a specific date
    // TIMESTAMP   An absolute point in time, with microsecond precision

    let typeBq = 'STRING';

    if (field.dataType === 'BOOLEAN') {
      typeBq = 'BOOL';
    } else if (
      field.semantics &&
      field.semantics.semanticGroup === 'DATETIME' &&
      (field.semantics.semanticType === 'YEAR_MONTH_DAY' ||
        field.semantics.semanticType === 'YEAR_MONTH_DAY_HOUR' ||
        field.semantics.semanticType === 'YEAR_MONTH_DAY_SECOND')
    ) {
      typeBq = 'DATETIME';
    } else if (field.semantics && field.semantics.semanticGroup === 'CURRENCY') {
      typeBq = 'NUMERIC';
    } else if (field.semantics && field.semantics.semanticGroup === 'NUMERIC') {
      // Decide if the field is integer or numeric
      typeBq = 'INT64';

      // TODO: this is a temporary fix for the issue with bq types are being switched between INT64 and NUMERIC #4357
      if (
        connector &&
        ((connector === 'google_ads' &&
          (field.name === 'conversions' ||
            field.name === 'video_quartile_p100_rate' ||
            field.name === 'video_quartile_p25_rate' ||
            field.name === 'video_quartile_p50_rate' ||
            field.name === 'video_quartile_p75_rate' ||
            field.name === 'targetCPA')) ||
          (connector === 'amazonmws' && (field.name === 'item_promotion_discount' || field.name === 'item_tax')) ||
          (connector === 'facebook_ads' &&
            (field.name === 'action_values_offsite_conversion__fb_pixel_purchase' ||
              field.name === 'action_values_1019233951617809')))
      ) {
        typeBq = 'NUMERIC';
      } else if (field.semantics.semanticGroup === 'PERCENT') {
        typeBq = 'NUMERIC';
      } else if (
        field.semantics.semanticGroup === 'NUMBER' &&
        field.semantics.formula &&
        field.semantics.formula.indexOf('/') > -1
      ) {
        // Formula uses division
        typeBq = 'NUMERIC';
      } else if (isCheckDecimal) {
        // Inspect data to determine if the field has decimal values
        let isDecimal = false;
        for (let i = 0; i < data.length; i++) {
          if (data[i][field.name] !== null && !Number.isInteger(data[i][field.name])) {
            isDecimal = true;
            break;
          }
        }

        if (isDecimal) {
          typeBq = 'NUMERIC';
        }

        // console.log('BQ field is INT64 or NUMERIC:', field.name, typeBq); // data.slice(0,40).map(d => d[field.name]));
      }
    }

    // console.log('getFieldTypeBigQuery:', dataType, semantics, typeBq);
    return typeBq;
  }

  buildTableSchema(reportSchema: any[], tableData: any[], connector?: string): any {
    const fieldsBigQuery: any[] = [];

    reportSchema.forEach((field: any) => {
      fieldsBigQuery.push({
        name: field.name,
        type: this.getFieldTypeBigQuery(field, tableData, true, connector),
        description: field.description,
        mode: 'NULLABLE',
      });
    });

    return {fields: fieldsBigQuery};
  }

  prepareData(tableData: any[], reportSchema: any[]) {
    // Prepare data for BigQuery ingestion, formatting DATETIME values without the 'Z'
    reportSchema.forEach((f: any) => {
      if (
        f.semantics &&
        f.semantics.semanticGroup === 'DATETIME' &&
        f.semantics.semanticType.indexOf('YEAR_MONTH_DAY') > -1
      ) {
        for (const datum of tableData) {
          if (datum[f.name]) {
            datum[f.name] = datum[f.name].replace('Z', '');
          }
        }
      }
    });
  }

  async exportReportData(
    account: GoogleAccount,
    projectId: string,
    datasetId: string,
    tablesData: Dictionary<any>,
    reportSchema: any[],
    bqSchema: any,
    existingTables: BigQueryTable[]
  ): Promise<any> {
    let error;
    let tableIdFull = '';
    const tableIdPrefix = projectId + ':' + datasetId + '.';

    try {
      // Clean up unwanted tables for the report
      ({account, results: existingTables} = await this.runRequest(account, async (updatedAccount: GoogleAccount) => {
        return await this.tableCleanup(tablesData, existingTables, projectId, datasetId, updatedAccount);
      }));

      // Create tables
      for (const tableName of Object.keys(tablesData)) {
        // Delete table if it exists
        tableIdFull = tableIdPrefix + tableName;

        if (existingTables.find(t => t.id === tableIdFull)) {
          ({account} = await this.runRequest(account, async (updatedAccount: GoogleAccount) => {
            return await this.tableDelete(projectId, datasetId, tableName, updatedAccount);
          }));
        }

        // Create table
        const tableDefinition = {
          schema: bqSchema,
          kind: 'bigquery#table',
          friendlyName: tableName,
          description: tableName,
          tableReference: {
            projectId: projectId,
            datasetId: datasetId,
            tableId: tableName, // The ID must contain only letters (a-z, A-Z), numbers (0-9), or underscores (_)
          },
        };
        ({account} = await this.runRequest(account, async (updatedAccount: GoogleAccount) => {
          return await this.tableCreate(projectId, datasetId, tableDefinition, updatedAccount);
        }));
      }

      // Insert data into tables
      // After dropping and re-creating tables, BigQuery may respond that the table doesn't exist for a couple of minutes
      // https://github.com/googleapis/google-cloud-go/issues/975
      // https://cloud.google.com/bigquery/docs/error-messages#metadata-errors-for-streaming-inserts
      const waitDurationSecondsInitial = 60;
      const waitDurationSecondsMax = 240;
      const waitDurationSeconds = 10;

      console.log('Tables created, wait before inserting data:', waitDurationSecondsInitial);
      await wait(waitDurationSecondsInitial * 1000);

      for (const [tableName, tableData] of Object.entries(tablesData)) {
        tableIdFull = tableIdPrefix + tableName;

        // Wait for table to exist before inserting data
        let tableExists = false;
        let waitDuration = 0;
        const waitStart = Date.now();
        console.log('Table insert data begin:', tableIdFull);

        while (waitDuration < waitDurationSecondsMax) {
          let results;
          ({account, results} = await this.runRequest(account, async (updatedAccount: GoogleAccount) => {
            return await this.tableGet(projectId, datasetId, tableName, updatedAccount);
          }));

          tableExists = results.exists;
          if (tableExists) {
            break;
          }

          await wait(waitDurationSeconds * 1000);
          waitDuration = (Date.now() - waitStart) / 1000;
        }

        // If any table in the set doesn't exist, then stop loading data into the set of tables
        if (!tableExists) {
          throw new Error('was not found');
        }

        // Prepare data for BigQuery
        this.prepareData(tableData, reportSchema);

        // Insert data into table in batches.  Limits: https://cloud.google.com/bigquery/quotas#streaming_inserts
        const batchSize = 5000;
        let bacthCount = 0;
        for (const tableDataChunk of chunkArray(tableData, batchSize)) {
          bacthCount++;
          console.log(
            'Table insert data chunk:',
            projectId,
            datasetId,
            tableName,
            tableData.length,
            batchSize,
            bacthCount
          );

          const rowsBigQuery = tableDataChunk.map((row: any) => {
            return {json: row};
          });
          const tableInsert = {
            kind: 'bigquery#tableDataInsertAllRequest',
            skipInvalidRows: false,
            ignoreUnknownValues: false,
            rows: rowsBigQuery,
          };

          // Retry insert when BigQuery erroneously says the table is "not found"
          const retriesMax = 4;
          let retries = 0;
          let waitSeconds = 5;
          let isSuccessfulInsert = false;

          while (!isSuccessfulInsert && retries <= retriesMax) {
            let insertErrors;
            ({account, results: insertErrors} = await this.runRequest(
              account,
              async (updatedAccount: GoogleAccount) => {
                return await this.tableInsertData(projectId, datasetId, tableName, tableInsert, updatedAccount);
              }
            ));

            if (insertErrors.length === 0) {
              isSuccessfulInsert = true;
            } else {
              // Retry when BigQuery erroneously says the table is "not found" when using streaming inserts
              const firstError = insertErrors[0];

              if (firstError.indexOf('not found') > 0 && retries < retriesMax) {
                retries++;
                waitSeconds *= 2;
                console.log('Retry table insert after delay:', retries, waitSeconds);
                await wait(waitSeconds * 1000);
              } else {
                throw new Error(firstError);
              }
            }
          }
        }
      }
    } catch (e) {
      // Log error with table ID
      error = `table '${tableIdFull}' ` + e.message;
      console.log('Export exception:', e);
    }

    return error;
  }

  async exportReports(
    account: GoogleAccount,
    exportData: any,
    reportsData: Dictionary<{report: any; request: Promise<ReportResponse>}>
  ): Promise<void> {
    // Set BigQuery projectId and datasetId
    const [projectId, datasetId] = exportData.destinationConfig.dataset.split(':');
    console.log(
      '\n================== Export reports to destination (project, dataset):',
      projectId,
      datasetId,
      account.email,
      new Date().toISOString()
    );

    let existingTables: BigQueryTable[];
    try {
      // Verify account has access to the project and dataset
      await this.verifyProject(projectId, account);
      await this.verifyDataset(projectId, datasetId, account);

      // Get existing tables in the dataset
      existingTables = await this.getTables(projectId, datasetId, account);
      // console.log('Existing tables:', existingTables.map(t => t.id));
      // console.dir(existingTables.map(t => t.id), {'maxArrayLength': null}); // Show full list of tables
    } catch (e) {
      const message = 'Verifying BigQuery access: ' + e.message;
      console.log(message);
      throw new ExportError([message]);
    }

    // Export all reports
    const promises: any = [];
    for (const [reportId, reportData] of Object.entries(reportsData)) {
      const errorPrefix = `Exporting report '${reportData.report.name}', `;

      promises.push(
        reportData.request
          .then(async json => {
            // Upload report
            const reportData = reportsData[reportId];
            console.log('Uploading report:', reportId, reportData.report.name);

            // Define export tables
            const tables: Dictionary<any> = this.chunkDataIntoTables(
              json.schema,
              json.data,
              reportData.report,
              exportData.destinationConfig.table,
              reportData.report.connector
            );

            // Define table schema for all export tables for the current report
            const bqSchema = this.buildTableSchema(json.schema, json.data, reportData.report.connector);
            // console.log('BQ table schema:', bqSchema);

            // Export data into tables, returning a single error for the set of tables
            const error = await this.exportReportData(
              account,
              projectId,
              datasetId,
              tables,
              json.schema,
              bqSchema,
              existingTables
            );
            if (error) {
              return errorPrefix + this.simplifyErrorMessage(error);
            } else {
              return '';
            }
          })
          .catch(e => {
            console.error(errorPrefix + e.message);
            return errorPrefix + this.simplifyErrorMessage(e.message);
          })
      );
    }

    const results = await Promise.all(promises); // Wait for all to finish

    // Throw export exception if there are errors
    const errors = results.filter(e => e !== '').map(e => e as string);
    if (errors.length > 0) {
      throw new ExportError(errors);
    }

    console.log('Export reports complete');
  }

  simplifyErrorMessage(error: string) {
    if (error.indexOf('Permission bigquery.tables.create denied on dataset') > -1) {
      return 'The owner of the export does not have permission to write to the dataset. See this article: https://support.powermyanalytics.com/portal/en/kb/articles/how-to-export-to-bigquery#Grant_Required_Roles_and_Permissions';
    }

    return error;
  }
}
