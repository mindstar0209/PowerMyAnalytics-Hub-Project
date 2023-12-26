import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {CodedError, ExportError} from '../../utils/errors/errors';
import {DataImporter} from '../base/base.importer';
import {SQLAccount, SQLOAuthProvider} from '../sql/sql.oauth';
import {ReportResponse} from '../base/report/base.report';
import {SQLDatabaseService} from '../../services/sql-database/sql-database.service';
import {DatabaseServiceConfigModel} from '../../config/sql-database';
import {NotificationsService} from '../../services/notifications/notifications.service';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {DateTime} from 'luxon';
import {decrypt} from '../../utils/encryption/encryption';
import {ConfigItem} from '@pma/shared/types/connector';

const DATE_FORMAT = 'yyyyMMddHHmmss';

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
    try {
      sqlConnection = new SQLDatabaseService(databaseConfig, () => {}, true);
      await sqlConnection.query('SHOW TABLES;');
    } catch (e) {
      console.error(e.message);
      throw new ExportError([e.message]);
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

            // MySql table names can only be 64 characters long
            const tableName = `${reportData.report.name
              .replace(/ /g, '_')
              .substring(0, 64 - DATE_FORMAT.length)}_${DateTime.now().toFormat(DATE_FORMAT)}`;
            await sqlConnection.formatDataByTable(tableName, json.data);
            try {
              console.log(`Updated the database to ${tableName}`);
              await sqlConnection.insert(tableName, json.data);
            } catch (e) {
              if (e.code === 'ER_DATA_TOO_LONG') {
                const field = e.message.split("'")[1];
                const maxLength = json.data.map(d => String(d[field]).length).reduce((a, b) => Math.max(a, b), 0);
                throw new CodedError(e.code, e.message + ' - Max length found - ' + maxLength);
              }

              console.error('Could not update the database');
              throw e;
            }
            return '';
          })
          .catch(e => {
            console.log('in catch');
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
