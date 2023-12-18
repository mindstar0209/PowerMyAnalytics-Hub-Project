import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsConnectorSchema} from './facebook_ads.schema';
import {FacebookAdsAccount} from '../../../facebook.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('FacebookAdsConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: FacebookAdsConnectorSchema;
  let account: FacebookAdsAccount;
  const config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new FacebookAdsConnectorSchema('facebook_ads', testEnvironment.database, [], new Set());
    account = {} as unknown as FacebookAdsAccount;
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
    expect(schema.getCurrency({...config, currency: 'USD'}, account)).toEqual('USD');
  });

  it('should get account currency as null', () => {
    expect(schema.getCurrency(config, account)).toBeNull();
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
