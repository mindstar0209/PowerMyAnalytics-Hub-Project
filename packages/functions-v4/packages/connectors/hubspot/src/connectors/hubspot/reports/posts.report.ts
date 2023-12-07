import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';

export class HubspotPostsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'posts';
  groupKeys = ['post_id'];

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    // TODO may need pagination
    if (account.scopes.includes('social')) {
      const client = HubSpotAuth.getClient(account);

      const posts = await client.posts();

      const report = posts.map((datum: any) => {
        return {
          date: new Date(datum.triggerAt),
          createdAt: new Date(datum.createdAt),
          post_id: datum.broadcastGuid,
          text: datum.messageText,
          image: datum.content.photoUrl || datum.content.imageUrl,
          url: datum.messageUrl,
          status: datum.status,
          channel: datum.channelKey.split(':')[0],
          clicks: datum.clicks, // for other social media metrics, submitted: https://community.hubspot.com/t5/APIs-Integrations/Social-media-reports-via-API/m-p/347026#M34039
        };
      });

      return new DataResponse(report);
    } else {
      return new DataResponse([]);
    }
  }

  queries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }

  reportQueries(account: HubspotAccount) {
    if (account.customObjects && this.type in account.customObjects)
      return [{account_id: account.id, filter: 'created'}];
    return this.queries(account);
  }
}
