import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ConfigItem} from '../../../../shared/types/connector';
import {ExportError} from '../../utils/errors/errors';
import {DataImporter} from '../base/base.importer';
import {FTPAccount, FTPOAuthProvider} from './ftp.oauth';
import {ReportResponse} from '../base/report/base.report';

const path = require('path');
const moment = require('moment');

export class FtpDestination extends DataImporter<FTPAccount, FTPOAuthProvider> {
  title = 'FTP';

  constructor() {
    super('ftp', new FTPOAuthProvider());
  }

  async accountConfig(account: FTPAccount): Promise<ConfigItem[]> {
    return [
      {
        type: 'TEXTINPUT',
        name: 'path',
        displayName: 'Directory Path',
        helpText: 'Where do you want your files saved?',
      },
    ];
  }

  async exportReports(
    account: FTPAccount,
    exportData: any,
    reportsData: Dictionary<{report: any; request: Promise<ReportResponse>}>
  ): Promise<void> {
    const now = new Date();
    const remoteDir = path.join(exportData.destinationConfig.path, now.toISOString().split('.')[0]).toString();
    console.log(remoteDir);
    let client: any;

    try {
      client = await this.provider.connect(account.token);
      await client.ensureDir(remoteDir); // Create remote directory
      await client.clearWorkingDir(); // Make sure it's empty, it should be anyway
    } catch (e) {
      const message = 'Verifying FTP access: ' + e.message;
      throw new ExportError([message]);
    }

    const promises = [];
    for (const [_, reportData] of Object.entries(reportsData)) {
      const errorPrefix = `Report '${reportData.report.name}': `;
      const now = new Date();
      const formattedDate = moment(now).format('YYYYMMDDhhmmss');
      const fileName = `${reportData.report.name.replace(/\s/g, '_').replace(/\./g, '_')}_${formattedDate}.json`;

      console.log('Requesting', reportData.report.name);

      promises.push(
        reportData.request
          .then(async res => {
            // Upload report
            console.log('Uploading', fileName);
            await client.uploadFrom(JSON.stringify(res), `${fileName}.json`);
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
