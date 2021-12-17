import {ConfigItem} from '../../../../shared/types/connector';
import {DataImporter} from '../base/base.importer';
import {FTPAccount, FTPOAuthProvider} from './ftp.oauth';


export class FtpDestination extends DataImporter<FTPAccount, FTPOAuthProvider> {
  title = 'FTP';

  constructor() {
    super('ftp_exports', new FTPOAuthProvider());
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
}