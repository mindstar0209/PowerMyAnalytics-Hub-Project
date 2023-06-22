import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonMwsConnectorSchema} from './amazonmws.schema';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('AmazonMwsConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: AmazonMwsConnectorSchema;
  let account: AmazonMwsAccount;
  const config: Dictionary<any> = {};
  beforeEach(() => {
    schema = new AmazonMwsConnectorSchema('amazonmws', testEnvironment.database, [], new Set());
    account = {} as unknown as AmazonMwsAccount;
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
    expect(schema.getCurrency(config, account)).toEqual(''); // TODO add expected result
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
