import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {TheTradeDeskAccount, TheTradeDeskOAuthProvider} from './thetradedesk.oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';
import {ConfigItem} from '@pma/shared/types/connector';

export type TheTradeDeskType = 'campaigns';

export interface TheTradeDeskReportDataConfig extends ReportDataConfig {
  type: TheTradeDeskType;
  advertiser_id?: string;
  page?: {PageStartIndex: number};
}

export interface TheTradeDeskAdvertiser {
  id: string;
  name: string;
  currency: string;
  campaignIds: string[];
}

export class TheTradeDeskConnector extends MigratedDataConnector<TheTradeDeskAccount, TheTradeDeskOAuthProvider> {
  dataStudioConfig = {
    appsScriptId: '1qZ0jljx8oHgvJo8GR8kiWFmZUcmvtCYtmgkQHHjPz6F9tUnP-BNixVpH',
    deploymentId: 'AKfycbyjf6DP6s9T2RszJMVAoAusek0qyRcp7d1O4OuBpm01pLEFNADwQskx1W6omIlbItIS',
    templateId: 'a4bfb9ef-c4c3-48f5-aef6-4c18278c7624',
  };

  reportTypes: TheTradeDeskType[] = ['campaigns'];

  constructor() {
    super('thetradedesk', new TheTradeDeskOAuthProvider());
    this.init();
  }

  async getAdvertisers(account: TheTradeDeskAccount): Promise<TheTradeDeskAdvertiser[]> {
    const advertisers = await this.provider.requestSync('advertiser/query/partner', account.token, {
      PageStartIndex: 0,
      PageSize: 10000,
      PartnerId: account.id,
    });

    const advertiserIdsMap: any = {};
    for (const advertiser of advertisers) {
      const advertiserCampaigns = await this.provider.requestSync('campaign/query/advertiser', account.token, {
        PageStartIndex: 0,
        PageSize: 10000,
        AdvertiserId: advertiser.AdvertiserId,
      });
      advertiserIdsMap[advertiser.AdvertiserId] = advertiserCampaigns.map((c: any) => c.CampaignId);
    }

    return advertisers.map((a: any) => ({
      id: a.AdvertiserId,
      name: a.AdvertiserName,
      currency: a.CurrencyCode,
      campaignIds: advertiserIdsMap[a.AdvertiserId],
    }));
  }

  async accountConfig(account: TheTradeDeskAccount, isTasker = false): Promise<ConfigItem[]> {
    let advertisers: TheTradeDeskAdvertiser[] = account.advertisers || [];
    if (isTasker) {
      advertisers = await this.getAdvertisers(account);

      await accountsService.update(this.provider.id(account), {advertisers});
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'advertiser_id',
        displayName: 'Advertisers',
        helpText: 'Select the advertisers you want to report on',
        options: advertisers.map(a => ({label: a.name, value: a.id})),
      },
    ];
  }

  async reportData(
    account: TheTradeDeskAccount,
    dateRange: DateRange,
    config: TheTradeDeskReportDataConfig
  ): Promise<AsyncDataResponse> {
    const reportQuery = (path: string, page = config.page) => {
      return this.provider.request(path, account.token, {
        ...page,
        PageSize: 10000,
        PartnerId: account.id,
      });
    };

    let path: string, req, res: DataResponse;

    switch (config.type) {
      case 'campaigns':
        path = 'campaign/query/advertiser';
        req = await reportQuery(path);

        res = req.data;
        return new DataResponse(res, req.extras);

      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: TheTradeDeskAccount) {
    const advertisers = account.advertisers || [];

    const configs = advertisers.map(a => ({advertiser_id: a.id}));

    const tasks: Dictionary<Omit<TheTradeDeskReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }
}
