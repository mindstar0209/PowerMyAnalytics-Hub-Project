import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {InitialTask} from '../../../background/tasker/tasker';
import {GoogleAccount, GoogleOAuthProvider} from '../google.oauth';
import {DataConnector} from '../../base/base.connector';
import {DateRange} from '../../../../../shared/interfaces/date-range';
import {DataResponse} from '../../base/data-response/data-response';

export class GoogleCloudSpannerConnector extends DataConnector<GoogleAccount, GoogleOAuthProvider> {
  title = 'Cloud Spanner';
  logoName = 'google/third_party/google_cloud_spanner';
  color = {base: '#1a73e8', contrast: 'white'};
  thirdPartyConnector = true;

  dataStudioConfig = {
    deploymentId: '22', // connectorId
  };

  constructor() {
    super('google_cloud_spanner', new GoogleOAuthProvider());
    this.init();
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: any): Promise<DataResponse> {
    return new DataResponse([]);
  }

  queries(account: GoogleAccount): Dictionary<any[]> {
    return {};
  }

  async getTasks(
    timeOffset: number | null,
    organizations: Set<string>,
    days?: number,
    from?: string,
    subType?: string,
    refId?: string,
    isUsage?: boolean
  ): Promise<InitialTask[]> {
    return [];
  }

  exports() {
    return {};
  }
}
