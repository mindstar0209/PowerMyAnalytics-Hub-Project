import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BigcommerceConnectorSchema} from './bigcommerce.schema';
import {BigcommerceAccount} from '../../../bigcommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('BigcommerceConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: BigcommerceConnectorSchema;
  let account: BigcommerceAccount;
  const config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new BigcommerceConnectorSchema('bigcommerce', testEnvironment.database, []);
    account = {} as unknown as BigcommerceAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = []; // TODO: Add items
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]); // TODO: Add expected result
  });

  it('should get account currency', () => {
    expect(schema.getCurrency(config, account)).toEqual(''); // TODO add expected result
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
