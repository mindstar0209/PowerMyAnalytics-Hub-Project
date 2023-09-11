import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../hubspot.connector';

export class HubspotPostsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'posts';
  groupKeys = ['post_id'];

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    // TODO may need pagination
    if (account.scopes.includes('social')) {
      const client = HubspotAuth.getClient(account);

      const req = await client.getPosts();
      const res = req.data;

      const report = res.map((datum: any) => {
        // TODO unused assigment
        datum.form_id = datum.breakdown;

        delete datum.breakdown;
        delete datum.mappedBreakdown;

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
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }
}
