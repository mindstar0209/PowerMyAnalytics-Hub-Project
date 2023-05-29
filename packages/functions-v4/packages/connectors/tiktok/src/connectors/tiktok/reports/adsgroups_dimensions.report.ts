import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {buildParams, TikTokReportDataConfig, tiktokStatus} from '../constants';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {pick} from 'lodash';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import * as httpErrors from 'http-errors';

export class TikTokAdsgroupsDimensionsReport extends DateInvariantConnectorReport<TikTokAccount> {
  type = 'adsgroups_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {campaigns_dimensions: {isUnique: true, keys: ['campaign_id']}};

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    const client = TikTokAuth.getClient(account);
    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Ad account not found');
    }
    const params = buildParams(config.account_id, config.page);
    const adsgroupsDimensions = await client.adsgroups(params);
    return adsgroupsDimensions.map((datum: any) => {
      const adGroupData: any = pick(datum, [
        'create_time',
        'modify_time',
        'schedule_start_time',
        'schedule_end_time',
        'schedule_type',
        'adgroup_id',
        'campaign_id',
        'adgroup_name',
        'bid_type',
        'conversion_bid',
        'budget',
        'budget_mode',
      ]);

      adGroupData.optimize_goal = datum.optimization_goal;
      adGroupData.bid = datum.bid_price;
      adGroupData.adgroup_status = tiktokStatus['adsgroups_dimensions'][datum.secondary_status];
      adGroupData.budget_mode = readableName(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX

      return adGroupData;
    });
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
