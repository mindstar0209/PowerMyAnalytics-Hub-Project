import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ConfigItem} from '../../../../shared/types/connector';
import {DataImporter} from '../base/base.importer';
import {FTPAccount, FTPOAuthProvider} from './ftp.oauth';

const path = require('path');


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
        helpText: 'Where do you want your files saved?'
      }
    ];
  }

  async exportReports(account: FTPAccount, exportData: any, reports: Dictionary<Promise<Response>>): Promise<void> {
    const now = new Date();
    const remoteDir = path.join(exportData.destinationConfig.path, now.toISOString().split('.')[0]).toString();

    const client = await this.provider.connect(account.token);
    await client.ensureDir(remoteDir); // Create remote directory
    await client.clearWorkingDir(); // Make sure it's empty, it should be anyway

    const promises = [];
    for (const [reportId, req] of Object.entries(reports)) {
      promises.push(req.then(async (res) => {
        if (res.status === 200) {
          console.log('Uploading', reportId);
          await client.uploadFrom(res.body, reportId + '.json');
        } else {
          console.error(await res.json());
        }
      }).catch(e => console.error(e)));
    }

    await Promise.all(promises); // Wait for all to finish
  }
}
