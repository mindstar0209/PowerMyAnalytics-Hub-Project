import {HubspotBaseUtmContentReport} from './_utm.report';

export class HubspotUtmCampaignReport extends HubspotBaseUtmContentReport {
  type = 'utm_campaign';
  utmType = 'campaign';
}
