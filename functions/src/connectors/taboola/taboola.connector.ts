import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {TaboolaAccount, TaboolaOAuthProvider} from './taboola.oauth';

type TaboolaType = 'inventory' | 'orders' | 'returns';

export interface TaboolaReportDataConfig extends ReportDataConfig {
  type: TaboolaType;
  page?: string;
}

export class TaboolaConnector extends DataConnector<TaboolaAccount, TaboolaOAuthProvider, TaboolaReportDataConfig> {

  dataStudioConfig = { // TODO all
    appsScriptId: '1ydk9VUDs2AeY6q7_k_Qh6TV5b4vwrTsZmG5tZsLJ2KwyrDIy81sR4Irn',
    deploymentId: 'AKfycbysbK_RSLcWOtdHsMMJ-diAZg3noFgSOGqjHe0PeW59aNwjjRi19jUhB7joxkRH54wC',
    templateId: '17Pxca9W3ERib7lGOWxeWM1p-eoVE3D6X'
  };

  reportTypes: TaboolaType[] = ['inventory', 'orders', 'returns'];

  constructor() {
    super('taboola', new TaboolaOAuthProvider());
  }

  async reportData(account: TaboolaAccount, dateRange: DateRange, config: TaboolaReportDataConfig): Promise<DataResponse> {
    // let req: DataResponse, res: any[] | any, report: any[], path: string, otherParams: any;

    return new DataResponse([]);
  }
}
