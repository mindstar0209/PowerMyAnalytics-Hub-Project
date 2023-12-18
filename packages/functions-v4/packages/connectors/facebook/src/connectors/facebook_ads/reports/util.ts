import {FacebookAdsReportDataConfig} from '../constants';
import {ReportFilter} from '@pma/shared/types/filter/filter';

export function reportTypeFilter(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
  if (!config.is_skadnetwork_attribution) {
    return undefined;
  }
  return {
    conditionGroups: [
      {
        includeExclude: 'include',
        conditions: [
          {
            field: 'is_skadnetwork_attribution',
            operator: '=',
            value: config.is_skadnetwork_attribution === 'true',
          },
        ],
      },
    ],
  };
}
