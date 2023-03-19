import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShopifyConnectorSchema} from './shopify.schema';
import {ShopifyAccount} from '../../../shopify.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('ShopifyConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: ShopifyConnectorSchema;
  let account: ShopifyAccount;
  const config: Dictionary<any> = {};

  beforeEach(() => {
    schema = new ShopifyConnectorSchema('shopify', testEnvironment.database, [], new Set());
    account = {currency: 'ILS'} as unknown as ShopifyAccount;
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
    expect(schema.getCurrency(config, account)).toEqual('ILS');
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
