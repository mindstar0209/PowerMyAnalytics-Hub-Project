import {HubspotBaseUtmContentReport} from './_base.utm.report';
import {HubspotAccount} from '../../../hubspot.account';

export class HubspotUtmMediumReport extends HubspotBaseUtmContentReport {
  type = 'utm_medium';
  utmType = 'medium';
  queries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }

  reportQueries(account: HubspotAccount) {
    if (account.customObjects && this.type in account.customObjects)
      return [{account_id: account.id, filter: 'created'}];
    return this.queries(account);
  }
}
