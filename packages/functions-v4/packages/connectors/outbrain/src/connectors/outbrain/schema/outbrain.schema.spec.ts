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
  let nativeFields: string[];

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

  it('should not customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items);
    nativeFields = result.map(item => item.name);

    expect(nativeFields).toEqual([
      'conversionRate',
      'viewConversionRate',
      'averageValue',
      'viewAverageValue',
      'totalAverageValue',
      'cpa',
      'totalCpa',
      'roas',
      'total_roas',
    ]);
  });

  it('should customize schema', async () => {
    if (account.marketers) {
      const items: Schema = [];
      nativeFields = (await schema.customize(items)).map(item => item.name);
      const result = await schema.customize(items, configSet, account);

      let customConversionNames: string[] = [];
      account.marketers.forEach(m =>
        m.custom.forEach(convName => {
          nativeFields.forEach(nf => customConversionNames.push(`${nf}${convName}`));
          outbrainCustomMetrics.forEach((key: string) => customConversionNames.push(`${key}_${convName}`));
        })
      );
      customConversionNames = customConversionNames.concat(nativeFields);

      const names = result.map(item => item.name);

      expect(names.length).toEqual(customConversionNames.length);
    }
  });

  it('should throw error when missing marketer from config', async () => {
    configSet = {marketer_id: new Set(['123', '456', '789'])} as Dictionary<any>;
    const items: Schema = [];

    await expect(() => schema.customize(items, configSet, account)).rejects.toThrow(
      'Can not access one or more of these outbrain marketers'
    );
  });

  it('should prevent duplicate custom metrics', async () => {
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
  });
});
