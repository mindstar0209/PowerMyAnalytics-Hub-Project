import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AdRollConnectorSchema} from './adroll.schema';
import {AdRollAccount} from '../../../adroll.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';

describe('AdRollConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: AdRollConnectorSchema;
  let account: AdRollAccount;
  const config: Dictionary<any> = {
    eid: new Set(),
  };

  beforeEach(() => {
    schema = new AdRollConnectorSchema('adroll', testEnvironment.database, [], new Set());
    account = {
      advertisables: [
        {eid: '123', name: '123-test', currency: 'ILS'},
        {eid: '456', name: '456-test', currency: 'CHF'},
      ],
    } as unknown as AdRollAccount;
  });

  it('should create', () => {
    expect(schema).toBeDefined();
  });

  it('should not customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  it('should get account currency with no sub-accounts', () => {
    expect(schema.getCurrency(config, account)).toEqual([]);
  });

  it('should get correct account currency with requested sub-account', () => {
    const config = {eid: new Set(['123'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('should get account currency with two requested sub-accounts', () => {
    const config = {eid: new Set(['123', '456'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS', 'CHF']);
  });

  it('should return empty array if account missing fields', () => {
    const badAccount: AdRollAccount = {advertisables: [{eid: '', name: '', currency: ''}]} as unknown as AdRollAccount;
    expect(schema.getCurrency(config, badAccount)).toEqual([]);
  });

  it('should fail to get account currency with a missing requested sub-account', () => {
    const config = {eid: new Set(['123', '789'])} as Dictionary<any>;
    expect(() => schema.getCurrency(config, account)).toThrow(
      new httpErrors.BadRequest(
        'Cannot access one or more of these AdRoll accounts. Please confirm that you have access and reconnect.'
      )
    );
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });

  it('should return null when no config currency or account currency', () => {
    expect(schema.getCurrency(config, undefined)).toEqual(null);
  });
});
