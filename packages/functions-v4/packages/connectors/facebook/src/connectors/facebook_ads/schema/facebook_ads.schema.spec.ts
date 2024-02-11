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
    account = {
      accounts: [{id: '123', name: 'test', custom: {1234: 'test'}}],
    } as unknown as FacebookAdsAccount;
    config = {
      account: ['123'],
    };
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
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

  it('should get account currency as null if no ad_account and no config', () => {
    expect(schema.getCurrency(undefined, account)).toEqual(null);
  });

  it('config should override default currency', () => {
    const config = {currency: 'ILS'};

    expect(schema.getCurrency(config, account)).toEqual('ILS');
  });
});
