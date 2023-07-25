import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {PinterestAdsConnectorSchema} from './pinterest_ads.schema';
import {PinterestAccount} from '../../../pinterest.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';

describe('PinterestAdsConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: PinterestAdsConnectorSchema;
  let account: PinterestAccount;
  const config: Dictionary<any> = {
    advertiser_id: new Set(),
  };

  beforeEach(() => {
    schema = new PinterestAdsConnectorSchema('pinterest_ads', testEnvironment.database, [], new Set());
    account = {
      advertisers: [
        {id: '123', name: '123-test-assets', currency: 'ILS'},
        {id: '456', name: '456-test-assets', currency: 'CHF'},
      ],
    } as unknown as PinterestAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result.length).toEqual(44); // fields were added
  });

  it('should get account currency with no sub-accounts', () => {
    expect(schema.getCurrency(config, account)).toEqual([]);
  });

  it('should get account currency with one requested sub-account', () => {
    const config = {advertiser_id: new Set(['123'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('should get account currency with one requested sub-account', () => {
    const config = {advertiser_id: new Set(['123', '456'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS', 'CHF']);
  });

  it('should get account currency with one requested sub-account', () => {
    const config = {advertiser_id: new Set(['123', '789'])} as Dictionary<any>;
    expect(() => schema.getCurrency(config, account)).toThrow(
      new httpErrors.BadRequest('You seem to not have access to one or more of these pinterest ads advertisers')
    );
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
