import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';
import {ExportError} from '../../utils/errors/errors';
import {DataImporter} from '../base/base.importer';
import {FTPAccount, FTPOAuthProvider} from './ftp.oauth';
import {ReportResponse} from '../base/report/base.report';
import {DateTime} from 'luxon';
// import * as os from "os";
// import * as fs from "fs";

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
            value: 'ftp',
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

  // createTempCsvFile(data, filename: string): string {
  //   // Write data to local file
  //   const tempDirectory = os.tmpdir();
  //   const filename = tempDirectory + '/' + [projectId, datasetId, tableId].join('_') + '.csv';
  //   console.log('Table insert data from file:', filename);
  //
  //   const dataCsv = body.rows.map((r: any) => r.json);
  //   const json2csvParser = new JSONParser({fields: Object.keys(dataCsv[0]), header: false});
  //   const csv = json2csvParser.parse(dataCsv);
  //   const utf8 = Buffer.from(csv).toString('utf8');
  //   fs.writeFileSync(filename, utf8);
  //   return filename;
  // }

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

    const promises = [];
    for (const [reportId, reportData] of Object.entries(reportsData)) {
      const errorPrefix = `Report '${reportData.report.name}': `;
      let fileName: string;
      // GA4 exports
      if (account.token.type === 'sftp' && exportData.destinationConfig.fileFormat === 'csv') {
        // fileName =
      } else {
        const formattedDate = DateTime.now().toFormat('yyyyMMddHHmmss');
        fileName = `${reportData.report.name.replace(/\s/g, '_').replace(/\./g, '_')}_${formattedDate}_${reportId}`;
      }
      console.log('Requesting', reportData.report.name);

      promises.push(
        reportData.request
          .then(async res => {
            // Upload report
            console.log('Uploading', fileName);
            await client.uploadFrom(JSON.stringify(res), `${fileName}.json`);
            // this.createTempCsvFile(reportData.request, reportData.report.name);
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
