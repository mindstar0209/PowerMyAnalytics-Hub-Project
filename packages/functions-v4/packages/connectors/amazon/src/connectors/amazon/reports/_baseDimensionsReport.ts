import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonAuth} from '../../../auth/amazon.auth';
import * as httpErrors from 'http-errors';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {amazonMWSMarketplaces} from '@pma-functions/connectors-amazonmws/src/connectors/amazonmws/constants';

export type AmazonAdsCampaignType = 'sp' | 'sb' | 'sd'; // Sponsored Products, Sponsored Brands, Sponsored Displays

export interface AmazonAdsReportDataConfig extends ReportDataConfig {
  profile_id: string;
  campaignType: AmazonAdsCampaignType;
  tactic?: string;
}
export abstract class AmazonBaseDimensionsReport extends DateInvariantConnectorReport<
  AmazonAdsAccount,
  AmazonAdsReportDataConfig
> {
  abstract buildData(data: DataResponse, campaignType: string, profileType?: string): DataResponse;

  async report(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig) {
    const client = AmazonAuth.getClient(account);

    const profile = (account.profiles || []).find(a => a.id === config.profile_id);
    if (!profile) {
      throw new httpErrors.BadRequest('Account not found');
    }

    const res = await client.adGroupsAndCampaigns(config, this.type);

    return this.buildData(res, config.campaignType, profile.type);
  }

  queries(account: AmazonAdsAccount) {
    const adAccounts = account.profiles || [];

    const spConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sp'}));
    const sbConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sb'}));
    const sdConfigs: any = adAccounts
      .filter(
        a => amazonMWSMarketplaces[a.marketplaceId] && amazonMWSMarketplaces[a.marketplaceId].supportSponsoredDisplayAds
      )
      .map(a => ({profile_id: a.id, campaignType: 'sd'}));

    return spConfigs.concat(sbConfigs, sdConfigs);
  }

  reportQueries(account: AmazonAdsAccount) {
    const adAccounts = account.profiles || [];
    return adAccounts.map(a => ({profile_id: a.id}));
  }
}
