import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorConnectorSchema} from './campaignmonitor.schema';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('CampaignMonitorConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: CampaignMonitorConnectorSchema;
  let account: CampaignMonitorAccount;
  const config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new CampaignMonitorConnectorSchema('campaignmonitor', testEnvironment.database, [], new Set());
    account = {
      clients: [
        {id: '123', name: '123-test', currency: 'ILS'},
        {id: '456', name: '456-test', currency: 'CHF'},
      ],
    } as unknown as CampaignMonitorAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  it('should get account currency', () => {
    const config = {id: new Set(['123'])} as Dictionary<any>;

    expect(schema.getCurrency(config, account)).toEqual('ILS');
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
