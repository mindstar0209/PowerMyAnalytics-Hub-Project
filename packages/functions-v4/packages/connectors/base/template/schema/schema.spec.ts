import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {__CONNECTOR_NAME__ConnectorSchema} from './__CONNECTOR_TYPE__.schema';
import {__PROVIDER_NAME__Account} from '../../../__PROVIDER_TYPE__.account';

describe('__CONNECTOR_NAME__ConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: __CONNECTOR_NAME__ConnectorSchema;
  let account: __PROVIDER_NAME__Account;
  beforeEach(() => {
    schema = new __CONNECTOR_NAME__ConnectorSchema(testEnvironment.database, []);
    account = {} as unknown as __PROVIDER_NAME__Account;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema', async () => {
    const items: Schema = []; // TODO: Add items
    const result = await schema.customize(items, account);
    expect(result).toEqual([]); // TODO: Add expected result
  });

  it('should get account currency', () => {
    expect(schema.getCurrency({}, account)).toEqual(''); // TODO add expected result
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});