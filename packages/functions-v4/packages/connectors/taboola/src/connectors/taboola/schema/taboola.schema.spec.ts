import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaConnectorSchema} from './taboola.schema';
import {TaboolaAccount} from '../../../taboola.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('TaboolaConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: TaboolaConnectorSchema;
  let account: TaboolaAccount;
  const config: Dictionary = {};

  beforeEach(() => {
    schema = new TaboolaConnectorSchema('taboola', testEnvironment.database, [], new Set());
    account = {accounts: {USD: 'abc,cde', ILS: 'xxx'}} as unknown as TaboolaAccount;
  });

  it('should create schema', () => {
    expect(schema).toBeTruthy();
  });

  it('should not customize schema ', async () => {
    const items: Schema = [];

    const result = await schema.customize(items, config, account);

    expect(result).toEqual([]);
  });

  it('should get account currency', () => {
    expect(schema.getCurrency({currency: 'USD'}, account)).toEqual('USD');
  });

  it('config should override account currency', () => {
    const config: Dictionary = {account_id: new Set(['xxx'])};

    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('invalid config should return null', () => {
    const config: Dictionary = {account: new Set(['xxx'])};

    expect(schema.getCurrency(config, account)).toEqual(null);
  });

  it('should throw an error when invalid account_id in config', () => {
    const config: Dictionary = {account_id: new Set(['yyy'])};

    expect(() => schema.getCurrency(config, account)).toThrow(
      new Error('Can not access one or more of these taboola accounts. Please reconnect. | ')
    );
  });

  it('should throw an error when account is empty', () => {
    const config: Dictionary = {account_id: new Set(['yyy'])};

    expect(() => schema.getCurrency(config, {...account, accounts: {}})).toThrow(
      new Error('Can not access one or more of these taboola accounts. Please reconnect. | ')
    );
  });
});
