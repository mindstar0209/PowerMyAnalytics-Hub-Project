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
  let configSet: Dictionary<any> = {};

  beforeEach(() => {
    schema = new OutbrainConnectorSchema('outbrain', testEnvironment.database, []);
    account = {
      marketers: [
        {id: '123', name: '123-test', custom: ['convName-1', 'convName-2']},
        {id: '456', name: '456-test', custom: ['convName-3', 'convName-4']},
      ],
    } as unknown as OutbrainAccount;
    configSet = {marketer_id: new Set(account.marketers?.map(m => m.id))} as Dictionary<any>;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  }, 10000);

  it('should not contain custom fields schema', async () => {
    const items: Schema = [];
    const nativeFields = schema.formulas('');
    const result = await schema.customize(items);
    expect(result).toEqual(nativeFields);
  });

  it('should customize schema', async () => {
    if (account.marketers) {
      const items: Schema = [];
      const result = await schema.customize(items, configSet, account);

      let customConversionNames: string[] = [];
      account.marketers.forEach(m =>
        m.custom.forEach(convName => {
          customConversionNames = customConversionNames.concat(schema.formulas(` ${convName}`).map(f => f.name));
          outbrainCustomMetrics.forEach((key: string) => customConversionNames.push(`${key}_${convName}`));
        })
      );
      const nativeFields = schema.formulas('').map(f => f.name);
      customConversionNames = customConversionNames.concat(nativeFields);

      const names = result.map(item => item.name);

      expect(names).toEqual(expect.arrayContaining(customConversionNames));
      expect(names.length).toEqual(customConversionNames.length);
    }
  });

  it('should throw error when missing marketer from config', async () => {
    if (account.marketers) {
      configSet = {marketer_id: new Set(['123', '456', '789'])} as Dictionary<any>;
      const items: Schema = [];

      await expect(() => schema.customize(items, configSet, account)).rejects.toThrow(
        'Can not access one or more of these outbrain marketers'
      );
    }
  });

  it('should prevent duplicate custom metrics', async () => {
    if (account.marketers) {
      account = {
        marketers: [
          {id: '123', name: '123-test', custom: ['convName-1']},
          {id: '456', name: '456-test', custom: ['convName-1', 'convName-2']},
        ],
      } as unknown as OutbrainAccount;
      const items: Schema = [];
      const schemaItems = await schema.customize(items, configSet, account);
      account = {
        marketers: [
          {id: '123', name: '123-test', custom: ['convName-1']},
          {id: '456', name: '456-test', custom: ['convName-2']},
        ],
      } as unknown as OutbrainAccount;
      const schemaItems1 = await schema.customize(items, configSet, account);

      expect(schemaItems.length).toEqual(new Set(schemaItems).size);
      expect(schemaItems).toEqual(schemaItems1);
    }
  });
});
