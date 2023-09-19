import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaConnectorSchema} from './taboola.schema';
import {TaboolaAccount} from '../../../taboola.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('TaboolaConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: TaboolaConnectorSchema;
  let account: TaboolaAccount;
  const config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new TaboolaConnectorSchema('taboola', testEnvironment.database, [], new Set());
    account = {} as unknown as TaboolaAccount;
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
