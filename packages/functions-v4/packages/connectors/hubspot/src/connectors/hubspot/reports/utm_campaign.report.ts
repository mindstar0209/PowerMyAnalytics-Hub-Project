import {HubspotBaseUtmContentReport} from './_base.utm.report';

export class HubspotUtmCampaignReport extends HubspotBaseUtmContentReport {
  type = 'utm_campaign';
  utmType = 'campaign';
}
