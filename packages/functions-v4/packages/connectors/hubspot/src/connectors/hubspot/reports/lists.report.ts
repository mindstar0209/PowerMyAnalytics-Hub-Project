import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../constants';

export class HubspotListsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'lists';
  groupKeys = ['list_id'];

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    const today = toShortISO(new Date());

    const req = await client.getContactLists(config.page);

    const res = req.data.lists;

    const report = res.map((datum: any) => {
      return {
        date: today,
        list_id: datum.listId,
        list_name: datum.name,
        list_type: datum.listType,
        lastSizeChangeAt: new Date(datum.metaData.lastSizeChangeAt),
        size: datum.metaData.size,
      };
    });

    return new DataResponse(report, req.extras);
  }

  queries(account: HubspotAccount) {
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }
}
