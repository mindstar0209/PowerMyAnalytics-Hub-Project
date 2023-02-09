import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {OutbrainConnectorSchema} from './outbrain.schema';
import {OutbrainAccount} from '../../../outbrain.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {outbrainCustomMetrics} from '../constants';

describe('OutbrainConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: OutbrainConnectorSchema;
  let account: OutbrainAccount;
  const config: Dictionary<any> = {
    marketer_id: new Set(),
  };

  beforeEach(() => {
    schema = new OutbrainConnectorSchema('outbrain', testEnvironment.database, []);
    account = {
      marketers: [
        {id: '123', name: '123-test', custom: ['convName-1', 'convName-2']},
        {id: '456', name: '456-test', custom: ['convName-3', 'convName-4']},
      ],
    } as unknown as OutbrainAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  }, 10000);

  it('should not customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  it('should customize schema', async () => {
    if (account.marketers) {
      const config = {marketer_id: new Set(['123'])} as Dictionary<any>;
      const items: Schema = [];
      const result = await schema.customize(items, config, account);

      const customConversionNames: string[] = [];
      account.marketers[0].custom.forEach(convName =>
        outbrainCustomMetrics.forEach((key: string) => customConversionNames.push(`${key}_${convName}`))
      );

      const names = result.map(item => item.name);

      expect(names).toEqual(expect.arrayContaining(customConversionNames));
      expect(names.length).toEqual(account.marketers[0].custom.length * 15); // 15 fields - conversions fields + formulas fields
    }
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
