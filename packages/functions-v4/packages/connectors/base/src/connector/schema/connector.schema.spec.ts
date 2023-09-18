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

    it('should override collection column suffix', async () => {
      jest
        .spyOn(schema, 'informationSchemaColumns')
        .mockImplementation(() =>
          Promise.resolve([
            {COLUMN_NAME: 'col1', DATA_TYPE: 'text', COLUMN_COMMENTS: 'collection', TABLE_NAMES: 'test_a,test_b'},
          ])
        );
      const columns = await schema.getConstantSchema(false);

      expect(columns.find(c => c.name === 'col1_key')!.label.endsWith(' [collection]')).toBeTruthy();
      expect(columns.find(c => c.name === 'col1_value')!.label.endsWith(' [collection]')).toBeTruthy();
    });

    it('should update currency only of column type is number', async () => {
      jest.spyOn(schema, 'informationSchemaColumns').mockImplementation(() =>
        Promise.resolve([
          {COLUMN_NAME: 'col1', DATA_TYPE: 'number', COLUMN_COMMENTS: 'currency', TABLE_NAMES: 'test_a,test_b'},
          {COLUMN_NAME: 'col2', DATA_TYPE: 'text', COLUMN_COMMENTS: 'currency', TABLE_NAMES: 'test_a,test_b'},
        ])
      );
      const columns = await schema.getConstantSchema(false);

      expect(columns.find(c => c.name === 'col1')!.semantics.semanticGroup!).toEqual('CURRENCY');
      expect(columns.find(c => c.name === 'col2')!.semantics.semanticGroup!).not.toEqual('CURRENCY');
    });

    it('should override concept type for columns that ends with _id', async () => {
      jest
        .spyOn(schema, 'informationSchemaColumns')
        .mockImplementation(() =>
          Promise.resolve([
            {COLUMN_NAME: 'col1_id', DATA_TYPE: 'number', COLUMN_COMMENTS: '', TABLE_NAMES: 'test_a,test_b'},
          ])
        );
      const columns = await schema.getConstantSchema(false);

      expect(columns.find(c => c.name === 'col1_id')!.semantics.conceptType).toEqual('DIMENSION');
    });

    it('should maintain legacy date column', async () => {
      jest
        .spyOn(schema, 'informationSchemaColumns')
        .mockImplementation(() =>
          Promise.resolve([
            {COLUMN_NAME: 'date', DATA_TYPE: 'datetime', COLUMN_COMMENTS: '', TABLE_NAMES: 'test_a,test_b'},
          ])
        );
      const columns = await schema.getConstantSchema(false);

      const date = columns.find(c => c.name === 'date');
      expect(date).toBeDefined();
      expect(date!.label.includes('Date And Time')).toBeTruthy();

      const dateActual = columns.find(c => c.name === 'date_actual');
      expect(dateActual).toBeDefined();
      expect(dateActual!.label === 'Date').toBeTruthy();

      const yearQuarter = columns.find(c => c.name === 'year_quarter');
      expect(yearQuarter).toBeDefined();
      expect(yearQuarter!.formula!.includes('_year')).not.toBeTruthy();
    });

    it('should create other date columns based on database date columns', async () => {
      jest.spyOn(schema, 'informationSchemaColumns').mockImplementation(() =>
        Promise.resolve([
          {COLUMN_NAME: 'date', DATA_TYPE: 'datetime', COLUMN_COMMENTS: '', TABLE_NAMES: 'test_a,test_b'},
          {COLUMN_NAME: 'date1', DATA_TYPE: 'date', COLUMN_COMMENTS: '', TABLE_NAMES: 'test_a'},
        ])
      );
      const columns = await schema.getConstantSchema(false);

      const date = columns.find(c => c.name === 'date1');
      expect(date).toBeDefined();

      const yearQuarter = columns.find(c => c.name === 'date1_year_quarter');
      expect(yearQuarter).toBeDefined();
      expect(yearQuarter!.label === 'Year Quarter (Date1)').toBeTruthy();
      expect(yearQuarter!.formula!.includes('date1_year')).toBeTruthy();
    });
  });
});
