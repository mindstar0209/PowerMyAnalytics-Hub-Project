import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {InitialTask} from '../../../background/tasker/tasker';
import {GoogleAccount, GoogleOAuthProvider} from '../google.oauth';
import {DataConnector} from '../../base/base.connector';
import {DateRange} from '../../../../../shared/interfaces/date-range';
import {DataResponse} from '../../base/data-response/data-response';

export class GoogleCampaignManagerConnector extends DataConnector<GoogleAccount, GoogleOAuthProvider> {
  title = 'Campaign Manager';
  logoName = 'google/third_party/google_campaign_manager';
  color = {base: '#1a73e8', contrast: 'white'};
  thirdPartyConnector = true;

  dataStudioConfig = {
    deploymentId: '12', // connectorId
  };

  constructor() {
    super('google_campaign_manager', new GoogleOAuthProvider());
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
