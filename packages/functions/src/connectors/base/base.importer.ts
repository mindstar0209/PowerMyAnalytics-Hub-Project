import {ProviderAccountDocument} from './account.document';
import {ConnectorOAuthProvider} from './base.oauth';
import {DataConnector, ReportDataConfig} from './base.connector';
import {AsyncDataResponse, DataResponse} from './data-response/data-response';
import {DateRange} from '../../utils/cache-live-range/cache-live-range';

export type DataImporterTypes = 'imports';

export interface DataImporterDataConfig extends ReportDataConfig {
  type: DataImporterTypes;
}

export abstract class DataImporter<T extends ProviderAccountDocument = ProviderAccountDocument, R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>> extends DataConnector<T, R> {
  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: ''
  };

  reportTypes: DataImporterTypes[] = ['imports'];

  tasksCollection = 'exports';

  dateRangeSensitive = {imports: 32}; // Create tasks 32 days max at a time
  tasksIncludeQuery = false;
  minTaskDays = 7;

  async reportData(account: T, dateRange: DateRange, config: DataImporterDataConfig): Promise<AsyncDataResponse> {
    return new DataResponse([]);
  }

  queries(account: T) {
    return {
      imports: [{}]
    };
  }

  exports(): { [key: string]: any } {
    return {
      config: this.exportConfig()
    };
  }
}
