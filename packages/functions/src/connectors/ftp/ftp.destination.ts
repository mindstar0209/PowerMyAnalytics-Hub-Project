import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';
import {ExportError} from '../../utils/errors/errors';
import {DataImporter} from '../base/base.importer';
import {FTPAccount, FTPOAuthProvider} from './ftp.oauth';
import {ReportResponse} from '../base/report/base.report';
import {DateTime} from 'luxon';
import {Parser as JSONParser} from 'json2csv';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Readable} from 'stream';

export class FtpDestination extends DataImporter<FTPAccount, FTPOAuthProvider> {
  title = 'FTP';

  constructor() {
    super('ftp', new FTPOAuthProvider());
  }

  async accountConfig(account: FTPAccount): Promise<ConfigItem[]> {
    return [
      {
        type: 'SELECT_SINGLE',
        name: 'fileFormat',
        displayName: 'file format',
        helpText: 'The file format you want your files saved with',
        options: [
          {
            label: `JSON`,
            value: 'json',
          },
          {
            label: `CSV`,
            value: 'csv',
          },
        ],
      },
      {
        type: 'TEXTINPUT',
        name: 'path',
        displayName: 'Directory Path',
        helpText: 'Where do you want your files saved?',
      },
    ];
  }

  private async uploadFile(client: any, fileName: string, data: string, ftpType: 'ftp' | 'sftp'): Promise<void> {
    if (ftpType === 'ftp') {
      const stream = new Readable();
      stream.push(data);
      stream.push(null);
      await client.uploadFrom(stream, fileName);
    } else {
      await client.uploadFrom(data, fileName);
    }
  }

  async exportReports(
    account: FTPAccount,
    exportData: any,
    reportsData: Dictionary<{report: any; request: Promise<ReportResponse>}>
  ): Promise<void> {
    let client: any;

    try {
      client = await this.provider.connect(account.token);
      await client.ensureDir(exportData.destinationConfig.path); // Create remote directory
    } catch (e) {
      const message = 'Verifying FTP access: ' + e.message;
      throw new ExportError([message]);
    }

    if (!exportData.destinationConfig.fileFormat) {
      exportData.destinationConfig.fileFormat = 'json';
    }

    const promises = [];
    for (const [reportId, reportData] of Object.entries(reportsData)) {
      const errorPrefix = `Report '${reportData.report.name}': `;

      let fileName: string;
      if (reportData.report.templateName === 'Cost Imports') {
        fileName = `${reportData.report.name.replace(/\s/g, '_').replace(/\./g, '_')}.${
          exportData.destinationConfig.fileFormat
        }`;
      } else {
        const formattedDate = DateTime.now().toFormat('yyyyMMddHHmmss');
        fileName = `${reportData.report.name.replace(/\s/g, '_').replace(/\./g, '_')}_${formattedDate}_${reportId}.${
          exportData.destinationConfig.fileFormat
        }`;
      }

      // we should get the date field from the http connectors endpoint
      const dateFields = ['date', 'DATE', 'date_actual', 'TimePeriod', 'Day', 'day'];

      console.log('Requesting', reportData.report.name);
      promises.push(
        reportData.request
          .then(async res => {
            // Upload report
            console.log('Uploading', fileName);
            if (exportData.destinationConfig.fileFormat === 'csv') {
              if (reportData.report.templateName === 'Cost Imports') {
                res.data.map((row: any) => {
                  dateFields.map(field => {
                    if (field in row) {
                      row[field] = toShortISO(row[field]);
                    }
                  });
                  return row;
                });
              }
              const json2csvParser = new JSONParser({fields: res.schema.map(s => s.name)});
              const csvData = json2csvParser.parse(res.data);
              await this.uploadFile(client, fileName, csvData, account.token.ftpType);
            } else {
              await this.uploadFile(client, fileName, JSON.stringify(res), account.token.ftpType);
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

    // Throw export exception if there are errors
    const errors = results.filter(e => e !== '').map(e => e as string);
    if (errors.length > 0) {
      throw new ExportError(errors);
    }
  }
}
