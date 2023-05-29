import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokConnectorSchema} from './tiktok.schema';
import {TikTokAccount} from '../../../tiktok.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';

describe('TikTokConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: TikTokConnectorSchema;
  let account: TikTokAccount;
  const config: Dictionary<any> = {
    account_id: new Set(),
  };
  beforeEach(() => {
    schema = new TikTokConnectorSchema('tiktok', testEnvironment.database, [], new Set());
    account = {
      advertisers: [
        {balance: 0, id: '123', timezone: 'Etc/GMT+6', currency: 'USD'},
        {balance: 0, id: '456', timezone: 'KPMG LLC', currency: 'MXN'},
      ],
    } as unknown as TikTokAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);

    expect(result[0].label).toEqual('Cost per Unique Subscribe');
    expect(result[0].description).toEqual(
      'The average cost for each unique Subscribe event that is attributed to your ads.'
    );
    expect(result[0].formula).toEqual('SUM(spend)/SUM(subscribe)');
    expect(result[9].label).toEqual('Cost per Subscribe');
    expect(result[9].description).toEqual('Cost per Subscribe');
    expect(result[9].formula).toEqual('SUM(spend)/SUM(total_subscribe)');
    expect(result[18].name).toEqual('subscribe_rate');
    expect(result[18].label).toEqual('Unique Subscribe Rate');
    expect(result[18].formula).toEqual('SUM(subscribe)/SUM(app_install) / 100');
    expect(result[27].name).toEqual('value_per_total_subscribe');
    expect(result[27].label).toEqual('Value per Subscribe');
    expect(result[27].description).toEqual('Value per Subscribe');
    expect(result[27].formula).toEqual('SUM(total_subscribe_value)/SUM(total_subscribe)');
  });

  it('should get account currency with no sub-accounts', () => {
    expect(schema.getCurrency(config, account)).toEqual([]);
  });

  it('should get correct account currency with requested sub-account', () => {
    const config = {account_id: new Set(['123'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['USD']);
  });

  it('should get account currency with two requested sub-accounts', () => {
    const config = {account_id: new Set(['123', '456'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['USD', 'MXN']);
  });

  it('should return empty array if account missing fields', () => {
    const badAccount: TikTokAccount = {advertisers: [{id: '', timezone: '', currency: ''}]} as unknown as TikTokAccount;
    expect(schema.getCurrency(config, badAccount)).toEqual([]);
  });

  it('should fail to get account currency with a missing requested sub-account', () => {
    const config = {account_id: new Set(['123', '789'])} as Dictionary<any>;
    expect(() => schema.getCurrency(config, account)).toThrow(
      new httpErrors.BadRequest('Can not access one or more of these TikTok marketers')
    );
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'} as Dictionary;
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });

  it('should return null when no config currency or account currency', () => {
    expect(schema.getCurrency(config, undefined)).toEqual(null);
  });
});
