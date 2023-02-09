import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BigCommerceConnectorSchema} from './bigcommerce.schema';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('BigCommerceConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: BigCommerceConnectorSchema;
  let account: BigCommerceAccount;
  const config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new BigCommerceConnectorSchema('bigcommerce', testEnvironment.database, []);
    account = {} as unknown as BigCommerceAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = []; // TODO: Add items
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]); // TODO: Add expected result
  });

  it('should return null when no config currency or account currency', () => {
    expect(schema.getCurrency(config, undefined)).toEqual(null);
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
