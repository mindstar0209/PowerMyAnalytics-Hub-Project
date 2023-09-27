import {SnapchatBaseStatsReport} from './_base.campaign.stats.report';

export class SnapchatStatsGenderAgeBucketReport extends SnapchatBaseStatsReport {
  type = 'stats_gender_age_bucket';
  breakdownDimension = 'gender,age';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};
}
