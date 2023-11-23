import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaConnectorSchema} from './taboola.schema';
import {TaboolaAccount} from '../../../taboola.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('TaboolaConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: TaboolaConnectorSchema;
  let account: TaboolaAccount;
  const config: Dictionary = {account_id: new Set(['7890'])};

  beforeEach(() => {
    schema = new TaboolaConnectorSchema('taboola', testEnvironment.database, [], new Set());
    account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should not customize schema', async () => {
    const items: Schema = [];

    const result = await schema.customize(items, config, account);

    expect(result).toEqual([]);
  });

  it('should get account currency', () => {
    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('config should override account currency', () => {
    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('invalid config should return null', () => {
    expect(schema.getCurrency({}, account)).toBeNull();
  });

  it('should throw an error when invalid account_id in config', () => {
    const invalid_config: Dictionary = {account_id: new Set(['321'])};

    expect(() => schema.getCurrency(invalid_config, account)).toThrow(
      new Error('Can not access one or more of these taboola accounts. Please reconnect. | ')
    );
  });

  it('should throw an error when account is empty', () => {
    account.accounts = {};

    expect(() => schema.getCurrency(config, account)).toThrow(
      new Error('Can not access one or more of these taboola accounts. Please reconnect. | ')
    );
  });
});
