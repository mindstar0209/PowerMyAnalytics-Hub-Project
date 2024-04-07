import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import * as httpErrors from 'http-errors';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';

export class TheTradeDeskConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: TheTradeDeskAccount) {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.advertiser_id as unknown as Set<string>;

      const allAccounts = account.advertisers ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest(
          'Cannot access one or more of these the trade desk accounts. Please confirm that you have access and reconnect.'
        );
      }
      return accounts.map(a => a.currency);
    }

    return null;
  }
}
