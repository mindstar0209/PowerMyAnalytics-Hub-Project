import {ConnectorSchema, NUMBER_FIELDS, TEXT_FIELDS} from './connector.schema';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('ConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: ConnectorSchema;
  beforeEach(() => {
    schema = new ConnectorSchema('test', testEnvironment.database, [], new Set(['date', 'date1']));
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  describe('consolidate type', () => {
    it('number fields should be number', () => {
      for (const type of NUMBER_FIELDS) {
        expect(ConnectorSchema.consolidateType(type)).toEqual('number');
      }
    });

    it('text fields should be text', () => {
      for (const type of TEXT_FIELDS) {
        expect(ConnectorSchema.consolidateType(type)).toEqual('text');
      }
    });

    it('non-number, non-text field should have its own type', () => {
      expect(ConnectorSchema.consolidateType('abc')).toEqual('abc');
    });
  });

  describe('columns', () => {
    it('should create columns based on database columns', async () => {
      jest.spyOn(schema, 'informationSchemaColumns').mockImplementation(() =>
        Promise.resolve([
          {COLUMN_NAME: 'col1', DATA_TYPE: 'text', COLUMN_COMMENTS: 'c,d,c', TABLE_NAMES: 'test_a,test_b'},
          {COLUMN_NAME: 'col2', DATA_TYPE: 'int', COLUMN_COMMENTS: '', TABLE_NAMES: 'test_a'},
        ])
      );
      const columns = await schema.columns();
      expect(columns).toEqual([
        {name: 'col1', dataType: 'text', comments: new Set(['c', 'd']), tables: ['a', 'b']},
        {name: 'col2', dataType: 'number', comments: new Set(), tables: ['a']},
      ]);
    });

    it('should create override column type based on database comment', async () => {
      jest
        .spyOn(schema, 'informationSchemaColumns')
        .mockImplementation(() =>
          Promise.resolve([
            {COLUMN_NAME: 'col1', DATA_TYPE: 'text', COLUMN_COMMENTS: 'a,type=abc,b', TABLE_NAMES: 'test_a,test_b'},
          ])
        );
      const columns = await schema.columns();
      expect(columns[0].dataType).toEqual('abc');
    });
  });
});
