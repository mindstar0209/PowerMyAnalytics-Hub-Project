import {BingPerformanceReport} from './_performance.report';

export class BingGoalsReport extends BingPerformanceReport {
  type = 'goals';

  reportType = 'GoalsAndFunnelsReport';
  requiredFields = ['Goal', 'AllConversions', 'AllRevenue']; // **Important** must use 'AllConversions', 'AllRevenue' because of changing the fields names and subsetFields handling
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'KeywordId',
    'GoalId',
    'Goal',
    'GoalType',
    'Assists',
    'DeviceType',
    'DeviceOS',
    'AllConversions',
    'AllRevenue',
  ];

  buildDatum(datum: any) {
    super.buildDatum(datum);

    // fix names to deprecated names (V13 to V12 names)
    datum.Conversions = datum.AllConversions;
    delete datum.AllConversions;

    datum.Revenue = datum.AllRevenue;
    delete datum.AllRevenue;

    return datum;
  }
}
