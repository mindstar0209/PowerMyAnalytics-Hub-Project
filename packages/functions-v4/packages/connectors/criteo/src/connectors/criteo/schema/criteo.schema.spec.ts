import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CriteoConnectorSchema} from './criteo.schema';
import {CriteoAccount} from '../../../criteo.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('CriteoConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: CriteoConnectorSchema;
  let account: CriteoAccount;
  const config: Dictionary<any> = {};

  beforeEach(() => {
    schema = new CriteoConnectorSchema('criteo', testEnvironment.database, [], new Set());
    account = {currency: 'HKD'} as unknown as CriteoAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should get account currency', () => {
    expect(schema.getCurrency({}, account)).toEqual('HKD');
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    const names = result.map(item => item.name);
    expect(names).toEqual(['CategoryId', 'Category', 'Device', 'Os']);
  });
});
