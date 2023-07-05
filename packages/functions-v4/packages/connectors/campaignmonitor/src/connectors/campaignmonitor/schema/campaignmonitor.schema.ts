import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import * as httpErrors from 'http-errors';

export class CampaignMonitorConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: CampaignMonitorAccount) {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.client_id as unknown as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts = account.clients ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest(
          'Can not access one or more of these campaign monitor accounts. Please reconnect. |'
        );
      }
      return accounts.map(a => a.currency);
    }

    return null;
  }
}
// export class QuoraConnectorSchema extends ConnectorSchema {
//   getCurrency(config?: Dictionary<string>, account?: QuoraAccount) {
//     if (config?.currency) {
//       return config.currency;
//     }
//
//     if (account && config) {
//       const relevantAccountIds = config.account_id as unknown as Set<string>;
//       console.log('relevantAccountIds', relevantAccountIds);
//
//       const allAccounts = account.accounts ?? [];
//       const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
//
//       if (accounts.length < relevantAccountIds.size) {
//         throw new httpErrors.BadRequest('Can not access one or more of these quora accounts. Please reconnect. | ');
//       }
//
//       return accounts.map(a => a.currency);
//     }
//
//     return null;
//   }
// }
