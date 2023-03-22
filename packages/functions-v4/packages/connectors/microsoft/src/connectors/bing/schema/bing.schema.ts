import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {MicrosoftAccount} from '../../../microsoft.account';
import * as httpErrors from 'http-errors';
import {utmMapping} from '../constants';

export class BingConnectorSchema extends ConnectorSchema {
  legacyDateColumn = 'TimePeriod';

  getCurrency(config?: Dictionary<string>, account?: MicrosoftAccount): null | string | string[] {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.account as unknown as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts = account.activeAccounts ?? [];
      const accounts = allAccounts.filter(({Id}) => relevantAccountIds.has(Id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest('You seem to not have access to one or more of these microsoft ads accounts');
      }

      return accounts.map(a => a.currency);
    }

    return null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: MicrosoftAccount) {
    // add UTM dependencies - for fixing UTM variables in formatReportData #2674
    for (const item of schema) {
      if (item.name in utmMapping) {
        item.dependencies = [utmMapping[item.name], 'account'];
      }
    }

    return schema;
  }
}
