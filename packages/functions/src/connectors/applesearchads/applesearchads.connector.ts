import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {AppleSearchAdsAccount, AppleSearchAdsOAuthProvider} from './applesearchads.oauth';

export type AppleSearchAdsType = 'campaigns';

export interface AppleSearchAdsReportDataConfig extends ReportDataConfig {
  type: AppleSearchAdsType;
  offset?: number;
}

export class AppleSearchAdsConnector extends MigratedDataConnector<AppleSearchAdsAccount, AppleSearchAdsOAuthProvider> {
  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: '',
  };

  constructor() {
    super('applesearchads', new AppleSearchAdsOAuthProvider());
    this.init();
  }

  async reportData(
    account: AppleSearchAdsAccount,
    dateRange: DateRange,
    config: AppleSearchAdsReportDataConfig
  ): Promise<AsyncDataResponse> {
    if (config.fields) {
      return new DataResponse([]);
    }

    let req, res: any;
    const otherParams: any = {
      limit: 1000,
      offset: config.page || 0,
    };
    const header = {'X-AP-Context': 'orgId=' + account.id};

    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request('campaigns', account.token, otherParams, header);
        res = req.data;

        return new DataResponse(res, req.extras);

      default:
        throw new Error('Must supply type');
    }
  }
}
