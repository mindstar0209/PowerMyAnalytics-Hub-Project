import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokConnectorSchema, tiktokInAppEventMetrics} from './tiktok.schema';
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
    expect(result[0].label).toEqual(
      `Cost per Unique ${tiktokInAppEventMetrics[0][0].toUpperCase()}${tiktokInAppEventMetrics[0].slice(1)}`
    );
    expect(result[9].name).toEqual(`cost_per_total_${tiktokInAppEventMetrics[0]}`);
    expect(result[18].formula).toEqual(`SUM(${tiktokInAppEventMetrics[0]})/SUM(app_install) / 100`);
    expect(result[27].description).toEqual(
      `Value per ${tiktokInAppEventMetrics[0][0].toUpperCase()}${tiktokInAppEventMetrics[0].slice(1)}`
    );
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
      new httpErrors.BadRequest('Can not access one or more of these tiktok advertisers')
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
