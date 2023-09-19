import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SnapchatConnectorSchema} from './snapchat.schema';
import {SnapchatAccount} from '../../../snapchat.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';

describe('SnapchatConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: SnapchatConnectorSchema;
  let account: SnapchatAccount;
  const config: Dictionary<any> = {};

  beforeEach(() => {
    schema = new SnapchatConnectorSchema('snapchat', testEnvironment.database, [], new Set());
    account = {
      adAccounts: [
        {id: '123', name: '123-test', currency: 'ILS'},
        {id: '456', name: '456-test', currency: 'CHF'},
      ],
    } as unknown as SnapchatAccount;
  });

  it('should create schema', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];

    const result = await schema.customize(items, config, account);

    expect(result.length).toBeGreaterThan(0);
  });

  it('should get account currency as null if no ad_account and no config', () => {
    expect(schema.getCurrency(undefined, account)).toEqual(null);
  });

  it('should get account currency with one requested sub-account', () => {
    const config = {ad_account: new Set(['123'])} as Dictionary;

    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('should get account currency with two requested sub-accounts', () => {
    const config = {ad_account: new Set(['123', '456'])} as Dictionary;

    expect(schema.getCurrency(config, account)).toEqual(['ILS', 'CHF']);
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};

    expect(schema.getCurrency(config, account)).toEqual('USD');
  });

  it('should fail to get account currency with a missing requested sub-account', () => {
    const config = {ad_account: new Set(['123', '456', '678'])} as Dictionary;

    expect(() => schema.getCurrency(config, account)).toThrow(
      new httpErrors.BadRequest('Can not access one or more of these snapchat accounts. Please reconnect. | ')
    );
  });
});
