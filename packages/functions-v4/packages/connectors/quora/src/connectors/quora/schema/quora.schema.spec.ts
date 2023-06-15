import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {QuoraConnectorSchema} from './quora.schema';
import {QuoraAccount, QuoraSubAccount} from '../../../quora.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';

describe('QuoraConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: QuoraConnectorSchema;
  let account: QuoraAccount;
  let config: Dictionary<any> = {
    account_id: new Set(),
  };
  beforeEach(() => {
    schema = new QuoraConnectorSchema('quora', testEnvironment.database, [], new Set());
    account = {
      accounts: [
        {
          id: '123',
          name: '123-test',
          currency: 'ILS',
        },
        {
          id: '456',
          name: '456-test',
          currency: 'CHF',
        },
      ],
    } as unknown as QuoraAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should not customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  // TODO: Ask if this edge case is possible
  it('should throw an error if account missing fields', () => {
    config = {account_id: new Set(['123', '456'])} as Dictionary<any>;
    const badSubAccount: QuoraSubAccount = {
      id: '',
      name: '',
      currency: '',
      campaigns: [{id: '', name: ''}],
    } as unknown as QuoraSubAccount;
    const badAccount: QuoraAccount = badSubAccount as unknown as QuoraAccount;

    expect(() => schema.getCurrency(config, badAccount)).toThrow(
      new httpErrors.BadRequest('Can not access one or more of these quora accounts. Please reconnect. | ')
    );
  });

  it('should fail to get account currency with a missing requested sub-account', () => {
    config = {account_id: new Set(['123', '789'])} as Dictionary<any>;

    expect(() => schema.getCurrency(config, account)).toThrow(
      new httpErrors.BadRequest('Can not access one or more of these quora accounts. Please reconnect. | ')
    );
  });

  it('should get account currency with no sub-accounts', () => {
    config = {account_id: new Set()} as Dictionary<any>;

    expect(schema.getCurrency(config, account)).toEqual([]);
  });

  it('should get correct account currency with requested sub-account', () => {
    config = {account_id: new Set(['123'])} as Dictionary<any>;

    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('should get account currency with two requested sub-accounts', () => {
    config = {account_id: new Set(['123', '456'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS', 'CHF']);
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });

  it('should return null when no config currency or account currency', () => {
    expect(schema.getCurrency(config, undefined)).toEqual(null);
  });
});
