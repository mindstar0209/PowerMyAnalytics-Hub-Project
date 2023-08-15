import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonMwsConnectorSchema} from './amazonmws.schema';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('AmazonMwsConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: AmazonMwsConnectorSchema;
  let account: AmazonMWSAccount;
  const config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new AmazonMwsConnectorSchema('amazonmws', testEnvironment.database, [], new Set());
    account = {} as unknown as AmazonMWSAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    const names = result.map(item => item.name);
    expect(names).toEqual(['reason_']);
  });

  it('should get account currency', () => {
    expect(schema.getCurrency(config, account)).toEqual(null);
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
