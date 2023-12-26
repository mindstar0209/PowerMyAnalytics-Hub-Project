import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsConnectorSchema} from './facebook_ads.schema';
import {FacebookAdsAccount} from '../../../facebook.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('FacebookAdsConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: FacebookAdsConnectorSchema;
  let account: FacebookAdsAccount;
  let config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new FacebookAdsConnectorSchema('facebook_ads', testEnvironment.database, [], new Set());
    account = {} as unknown as FacebookAdsAccount;
    config = {
      account: ['123'],
    };
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, {
      ...account,
      accounts: [{id: '123', account_status: 3, name: 'test', custom: {1234: 'test'}}],
    });
    const names = result.map(i => i.name);
    [
      'actions_1234',
      'action_values_1234',
      'cost_per_action_type_1234',
      'actions_custom_total_123',
      'cost_per_action_type_custom_total_123',
    ].forEach(name => {
      expect(names).toContain(name);
    });
  });

  it('should get account currency', () => {
    expect(schema.getCurrency({...config, currency: 'USD'}, account)).toEqual('USD');
  });

  it('should get account currency as null', () => {
    expect(schema.getCurrency(config, account)).toBeNull();
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
