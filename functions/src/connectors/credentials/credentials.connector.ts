import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {CredentialsInputAccount, CredentialsInputOAuthProvider} from './credentials.oauth';

type CredentialsInputType = 'sites' | 'orders';

interface CredentialsInputReportDataConfig extends ReportDataConfig {
  type: CredentialsInputType;
}

export class CredentialsInputConnector extends DataConnector<CredentialsInputAccount, CredentialsInputOAuthProvider, CredentialsInputReportDataConfig> {
  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: ''
  };

  constructor() {
    super('credentialsinput', new CredentialsInputOAuthProvider());
  }

  async reportData(account: CredentialsInputAccount, dateRange: DateRange, config: CredentialsInputReportDataConfig): Promise<DataResponse> {
    return new DataResponse([]);
  }
}
