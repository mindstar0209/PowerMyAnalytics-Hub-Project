import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {AdRollAccount} from '../../../adroll.account';
import * as httpErrors from 'http-errors';

export class AdRollConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: AdRollAccount) {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.eid as unknown as Set<string>;

      const allAccounts = account.advertisables ?? [];
      const accounts = allAccounts.filter(({eid}) => relevantAccountIds.has(eid));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest(
          'Cannot access one or more of these AdRoll accounts. Please confirm that you have access and reconnect.'
        );
      }
      return accounts.map(a => a.currency);
    }

    return null;
  }
}
