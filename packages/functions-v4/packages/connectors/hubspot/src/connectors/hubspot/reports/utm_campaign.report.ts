import {HubspotBaseUtmContentReport} from './_base.utm.report';
import {HubspotAccount} from '../../../hubspot.account';

export class HubspotUtmCampaignReport extends HubspotBaseUtmContentReport {
  type = 'utm_campaign';
  utmType = 'campaign';
  queries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }

  reportQueries(account: HubspotAccount) {
    if (account.customObjects && this.type in account.customObjects)
      return [{account_id: account.id, filter: 'created'}];
    return this.queries(account);
  }
}
