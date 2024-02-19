import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {AppleSearchAdsAccount, AppleSearchAdsOAuthProvider} from './applesearchads.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';
import {ConfigItem} from '@pma/shared/types/connector';
import * as oauth2 from 'simple-oauth2';

export type AppleSearchAdsType =
  | 'campaigns_dimensions'
  | 'adgroups_dimensions'
  | 'ads_dimensions'
  | 'campaigns'
  | 'adgroups'
  | 'ads';

export interface AppleSearchAdsReportDataConfig extends ReportDataConfig {
  type: AppleSearchAdsType;
  offset?: number;
  campaignId?: string;
}

export class AppleSearchAdsConnector extends MigratedDataConnector<AppleSearchAdsAccount, AppleSearchAdsOAuthProvider> {
  wwwConnectorId = 'apple-search-ads';

  dateRangeInvariant = new Set<AppleSearchAdsType>(['campaigns_dimensions', 'adgroups_dimensions', 'ads_dimensions']);
  dateRangeSensitive: Dictionary<number> = {
    campaigns: 90,
    adgroups: 90,
    ads: 90,
  };

  dataStudioConfig = {
    sourceNames: ['APPLE_SEARCH_ADS'],
    appsScriptId: '1SKsTaxM6p3wNekavNYBN7In9j88Alu4eGSTITEkZ-ft9Eg_eo7sJDwRG',
    deploymentId: 'AKfycbyPzcfgNCNqEEAPR5_e2cyZt5eKcPrG_O8EzJtl8B7Nm4PsE6kLrs5cUXdh-y6I7_Bd',
    templateId: '2b893642-0452-4386-ad86-595be49eabb0',
  };

  reportTypes: AppleSearchAdsType[] = [
    'campaigns_dimensions',
    'adgroups_dimensions',
    'ads_dimensions',
    'campaigns',
    'adgroups',
    'ads',
  ];

  constructor() {
    super('applesearchads', new AppleSearchAdsOAuthProvider());
    this.init();
  }

  private async requestSync(path: string, token: oauth2.Token, orgId: string): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.provider.request(
        path,
        token,
        {limit: 1000, offset: pagination.page},
        orgId
      );
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async getCampaigns(account: AppleSearchAdsAccount): Promise<Dictionary<string>> {
    const res = await this.requestSync('campaigns', account.token, account.id);

    const campaigns: Dictionary<string> = {};
    res.forEach((c: any) => {
      campaigns[c.id] = c.name;
    });

    return campaigns;
  }

  async accountConfig(account: AppleSearchAdsAccount, isTasker = false): Promise<ConfigItem[]> {
    const config = super.accountConfig(account);

    if (isTasker) {
      const campaigns = await this.getCampaigns(account);
      await accountsService.update(this.provider.id(account), {campaigns});
    }

    return config;
  }

  async reportData(
    account: AppleSearchAdsAccount,
    dateRange: DateRange,
    config: AppleSearchAdsReportDataConfig
  ): Promise<AsyncDataResponse> {
    if (config.fields) {
      return new DataResponse([]);
    }

    let req, res: DataResponse;
    let body: any = {
      pagination: {
        limit: 1000,
        offset: config.page || 0,
      },
    };
    const orgId = account.id;

    switch (config.type) {
      case 'campaigns_dimensions':
        req = await this.provider.request('campaigns/find', account.token, {}, orgId, 'POST', body);
        res = req.data;

        return new DataResponse(res, req.extras);
      case 'adgroups_dimensions':
        req = await this.provider.request('adgroups/find', account.token, {}, orgId, 'POST', body);
        res = req.data;

        return new DataResponse(res, req.extras);
      case 'ads_dimensions':
        req = await this.provider.request('ads/find', account.token, {}, orgId, 'POST', body);
        res = req.data;

        return new DataResponse(res, req.extras);

      case 'campaigns':
      case 'adgroups':
      case 'ads':
        const selector = {
          ...body,
          orderBy: [{field: 'impressions', sortOrder: 'ASCENDING'}],
        };
        body = {
          selector,
          startTime: toShortISO(dateRange.start),
          endTime: toShortISO(dateRange.end),
          granularity: 'DAILY',
        };

        const path =
          config.type === 'campaigns' ? 'reports/campaigns' : `reports/campaigns/${config.campaignId}/${config.type}`;
        req = await this.provider.request(path, account.token, {}, orgId, 'POST', body);
        res = req.data.reportingDataResponse.row;

        return new DataResponse(res, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: AppleSearchAdsAccount) {
    const campaigns = account.campaigns ?? [];

    const queries: Dictionary = {
      campaigns_dimensions: [{[this.mainKey]: account.id}],
      adgroups_dimensions: [{[this.mainKey]: account.id}],
      ads_dimensions: [{[this.mainKey]: account.id}],
      campaigns: [{[this.mainKey]: account.id}],
      adgroups: campaigns.map(c => ({campaignId: c.id})),
      ads: campaigns.map(c => ({campaignId: c.id})),
    };

    return queries;
  }
}
