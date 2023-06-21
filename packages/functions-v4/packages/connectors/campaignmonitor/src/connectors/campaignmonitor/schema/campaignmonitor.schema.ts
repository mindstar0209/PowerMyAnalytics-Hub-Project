import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';

export class CampaignMonitorConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: CampaignMonitorAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: CampaignMonitorAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey];
      console.log('relevantAccountIds', relevantAccountIds);
      const allAccounts = req.accountSnapshot.get('clients') || [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError(
          'Can not access one or more of these campaign monitor accounts. Please reconnect. | '
        );
      }
      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }
    return schema;
  }
}
