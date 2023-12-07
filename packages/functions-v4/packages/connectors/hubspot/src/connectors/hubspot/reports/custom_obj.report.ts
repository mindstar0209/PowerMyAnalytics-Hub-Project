import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotReportDataConfig} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';

import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {HubSpotAuth} from '../../../auth/hubspot.auth';

export class CustomObjectsReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'custom_objects';
  isCache = false;
  queries(account: HubspotAccount): Dictionary[] {
    return [];
  }

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig): Promise<DataResponse> {
    const client = HubSpotAuth.getClient(account);
    return await client.customObject(account, dateRange, config);
  }

  reportQueries(account: HubspotAccount): Dictionary[] {
    if (account.customObjects) {
      return Object.keys(account.customObjects).map(key => {
        return {
          [key]: [{account_id: account.id, filter: 'cretated'}],
        };
      });
    }
    return [];
  }
}
