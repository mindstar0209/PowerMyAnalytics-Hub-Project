import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {buildParams, tiktokOnOffStatus, TikTokReportDataConfig, tiktokStatus} from '../constants';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import * as httpErrors from 'http-errors';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import {database} from '@pma-functions/core/src/firebase';

export class TikTokCampaignsDimensionsReport extends DateInvariantConnectorReport<TikTokAccount> {
  type = 'campaigns_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    TikTokAPIClient.rtdb = database();

    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Ad account not found');
    }
    const client = TikTokAuth.getClient(account);
    const params = buildParams(config.account_id, config.page);

    const campaignsReport = await client.campaigns(params);

    return campaignsReport.map((datum: any) => {
      delete datum.advertiser_id;

      datum.status = tiktokStatus['campaigns_dimensions'][datum.secondary_status];
      datum.budget_mode = readableName(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX
      datum.opt_status = tiktokOnOffStatus[datum.operation_status];

      return datum;
    });
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
