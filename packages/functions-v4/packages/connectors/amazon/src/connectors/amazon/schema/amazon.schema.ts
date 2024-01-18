import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {AmazonAdsAccount} from '../../../amazon.account';
import * as httpErrors from 'http-errors';

export class AmazonConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: AmazonAdsAccount) {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.profile_id as unknown as Set<string>;

      const allAccounts = account.profiles ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest(
          'Cannot access one or more of these Amazon accounts. Please confirm that you have access and reconnect.'
        );
      }
      return accounts.map(a => a.currency).filter(Boolean) as string[];
    }

    return null;
  }
}
