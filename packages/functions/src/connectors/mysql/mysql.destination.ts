import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ExportError} from '../../utils/errors/errors';
import {DataImporter} from '../base/base.importer';
import {SQLAccount, SQLOAuthProvider} from '../sql/sql.oauth';
import {ReportResponse} from '../base/report/base.report';
import {SQLDatabaseService} from '../../services/sql-database/sql-database.service';
import {DatabaseServiceConfigModel} from '../../config/sql-database';
import {NotificationsService} from '../../services/notifications/notifications.service';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {decrypt} from '../../utils/encryption/encryption';
import {ConfigItem} from '@pma/shared/types/connector';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';

export class MySqlDestination extends DataImporter<SQLAccount, SQLOAuthProvider> {
  title = 'MySql';

  constructor() {
    super('mysql', new SQLOAuthProvider());
    SQLDatabaseService.init(new OrganizationsService(), new NotificationsService());
  }

  async accountConfig(account: SQLAccount): Promise<ConfigItem[]> {
    return [
      {
        type: 'TEXTINPUT',
        name: 'database',
        displayName: 'Database name',
        helpText: 'Provide the name of the database',
      },
    ];
  }

  async getTables(account: SQLDatabaseService) {
    return account.query('SHOW TABLES;');
  }

  async tableCreate(account: SQLDatabaseService, tableName: string, tableData: Dictionary[]): Promise<any> {
    console.log('Creating table:', tableName);
    await account.formatDataByTable(tableName, tableData);
  }

  async tableInsertData(account: SQLDatabaseService, tableName: string, tableData: Dictionary): Promise<any> {
    console.log('Inserting data to table:', tableName);
    await account.insert(tableName, tableData);
  }

  async tableRemoveData(
    account: SQLDatabaseService,
    tableName: string,
    obj: Dictionary,
    additionalWhere?: string
  ): Promise<any> {
    console.log('Removing report data from table:', tableName);
    await account.remove(tableName, obj, additionalWhere);
  }

  async tableRemoveColumns(account: SQLDatabaseService, tableName: string, existingTables: any, reportFields: any) {
    if (!existingTables.includes(tableName)) {
      console.log('Table does not exist:', tableName);
      return;
    }

    const tableColumns = await account.getTableColumns(tableName);
    const removeColumns = tableColumns
      .filter(c => c.COLUMN_NAME !== 'id' && !reportFields.includes(c.COLUMN_NAME))
      .map(c => c.COLUMN_NAME);
    if (removeColumns.length) {
      console.log('Remove table columns that were deleted from report', removeColumns);
      const dropColumns = removeColumns.map(c => `DROP \`${c}\``).join(', ');
      await account.query(`ALTER TABLE \`${tableName}\` ${dropColumns}`);
    }
  }

  getTableDates(data: any[], report: any): Dictionary<any> {
    const tableDates: Dictionary = {};

    // If report includes a date field then chunk data into multiple tables by date. Otherwise, export data in 1 table.
    const reportDateFields = report.fields.filter((field: string) => this.dateFields.includes(field));
    const reportDateFieldFirst = reportDateFields.length ? reportDateFields[0] : null;
    const reportTime = new Date(report.dateRange.dateEnd).getTime() - new Date(report.dateRange.dateStart).getTime();
    console.log('Report data range:', report.dateRange.dateStart, report.dateRange.dateEnd, reportTime / dayTime);

    if (reportDateFieldFirst) {
      data.forEach((d: any) => {
        if (d[reportDateFieldFirst]) {
          if (!(reportDateFieldFirst in tableDates)) {
            tableDates[reportDateFieldFirst] = [];
          }
          const date = toShortISO(d[reportDateFieldFirst]);
          if (!(date in tableDates[reportDateFieldFirst])) {
            tableDates[reportDateFieldFirst].push(date);
          }
        }
      });
    }

    return tableDates;
  }

  async exportReports(
    account: SQLAccount,
    exportData: any,
    reportsData: Dictionary<{report: any; request: Promise<ReportResponse>}>
  ): Promise<void> {
    const databaseConfig: DatabaseServiceConfigModel = {
      host: account.token.host,
      user: account.token.user,
      password: decrypt(account.token.password),
      database: exportData.destinationConfig.database,
    };

    let sqlConnection: SQLDatabaseService;
    let existingTables: any;
    try {
      sqlConnection = new SQLDatabaseService(databaseConfig, undefined, true);
      existingTables = await this.getTables(sqlConnection);
    } catch (e) {
      console.error(e.message);
      throw new ExportError([e.message]);
    }

    existingTables = existingTables.map((table: any) => Object.values(table)[0]);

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

            const tableDates = this.getTableDates(json.data, reportData.report);

            // MySql table names can only be 64 characters long
            const tableName = `${reportData.report.name.replace(/ /g, '_').substring(0, 64)}`;
            try {
              // Clean up unwanted tables for the report
              await this.tableCreate(sqlConnection, tableName, json.data);
              await this.tableRemoveColumns(sqlConnection, tableName, existingTables, reportData.report.fields);
              await this.tableRemoveData(sqlConnection, tableName, tableDates);
              console.log('Table insert data begin:', tableName);
              await this.tableInsertData(sqlConnection, tableName, json.data);
            } catch (e) {
              console.error('Could not update the database');
              throw e;
            }
            return '';
          })
          .catch(e => {
            console.error(errorPrefix + e.message);
            return errorPrefix + e.message;
          })
      );
    }

    const results = await Promise.all(promises); // Wait for all to finish
    await sqlConnection.destroy();

    // Throw export exception if there are errors
    const errors = results.filter(e => e !== '').map(e => e as string);
    if (errors.length > 0) {
      throw new ExportError(errors);
    }

    console.log('Export reports complete');
  }
}
