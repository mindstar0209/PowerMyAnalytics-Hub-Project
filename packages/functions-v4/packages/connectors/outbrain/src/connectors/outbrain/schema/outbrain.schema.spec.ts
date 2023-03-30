import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {OutbrainConnectorSchema} from './outbrain.schema';
import {OutbrainAccount} from '../../../outbrain.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('OutbrainConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: OutbrainConnectorSchema;
  let account: OutbrainAccount;
  let config: Dictionary<any> = {};

  beforeEach(() => {
    schema = new OutbrainConnectorSchema('outbrain', testEnvironment.database, [], new Set());
    account = {
      marketers: [
        {id: '123', name: '123-test', custom: ['convName-1', 'convName-2']},
        {id: '456', name: '456-test', custom: ['convName-3', 'convName-4']},
      ],
    } as unknown as OutbrainAccount;
    config = {marketer_id: new Set(['123', '456'])};
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  }, 10000);

  it('should customize schema only with outbrain formulas', async () => {
    const items: Schema = [];
    const result = await schema.customize(items);
    const fields = result.map(item => item.name);

    expect(fields.length).toBeGreaterThan(0);
  });

  it('should customize schema', async () => {
    const items: Schema = [];
    const basicSchema = await schema.customize(items);
    const CustomizeSchema = await schema.customize(items, config, account);

    expect(CustomizeSchema.length).toBeGreaterThan(basicSchema.length);
  });

  it('should throw error when missing marketer from config', async () => {
    config = {marketer_id: new Set(['123', '456', '789'])} as Dictionary<any>;
    const items: Schema = [];
    await expect(() => schema.customize(items, config, account)).rejects.toThrow(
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
    const schemaItems = await schema.customize(items, config, account);

    account = {
      marketers: [
        {id: '123', name: '123-test', custom: ['convName-1']},
        {id: '456', name: '456-test', custom: ['convName-2']},
      ],
    } as unknown as OutbrainAccount;
    const schemaItems1 = await schema.customize(items, config, account);

    expect(schemaItems).toEqual(schemaItems1);
  });
});
