import {ProviderAccountDocument} from './account.document';
import {ConnectorOAuthProvider} from './base.oauth';
import {DataConnector} from './base.connector';

export abstract class DataImporter<T extends ProviderAccountDocument = ProviderAccountDocument, R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>> extends DataConnector<T, R> {
  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: ''
  };

  async queries(account: T) {
    return {
      imports: [{}]
    };
  }
}
