export const api_version = 'v3.3';

export type CampaignMonitorType =
  | 'lists'
  | 'segments'
  | 'campaigns'
  | 'automations'
  | 'lists_dimensions'
  | 'segments_dimensions'
  | 'campaigns_dimensions'
  | 'automations_dimensions';

export const CampaignMonitorDimensionsReports: CampaignMonitorType[] = [
  'lists_dimensions',
  'campaigns_dimensions',
  'automations_dimensions',
];
