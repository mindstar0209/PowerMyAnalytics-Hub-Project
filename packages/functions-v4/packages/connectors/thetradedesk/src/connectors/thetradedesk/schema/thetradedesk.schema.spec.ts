import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TheTradeDeskConnectorSchema} from './thetradedesk.schema';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import * as httpErrors from 'http-errors';

describe('TheTradeDeskConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: TheTradeDeskConnectorSchema;
  let account: TheTradeDeskAccount;
  let config: Dictionary<any> = {};

  beforeEach(() => {
    schema = new TheTradeDeskConnectorSchema('thetradedesk', testEnvironment.database, [], new Set());
    account = {
      advertisers: [
        {id: 'aaa', currency: 'ILS'},
        {id: 'bbb', currency: 'CHF'},
      ],
    } as unknown as TheTradeDeskAccount;
    config = {advertiser_id: new Set(['aaa'])};
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  it('should get correct client currency with requested sub-account', () => {
    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('should get advertisers currency with two requested sub-accounts', () => {
    const config = {advertiser_id: new Set(['aaa', 'bbb'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS', 'CHF']);
  });

  it('should fail to get account currency with a missing requested sub-account', () => {
    const config = {advertiser_id: new Set(['aaa', 'ccc'])} as Dictionary<any>;
    expect(() => schema.getCurrency(config, account)).toThrow(
      new httpErrors.BadRequest(
        'Cannot access one or more of these the trade desk accounts. Please confirm that you have access and reconnect.'
      )
    );
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
