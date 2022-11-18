import {SchemaItem} from '@pma/shared/types/connector';
import {ConnectorReporterCollection} from './connector.reporter.collection';

describe('ConnectorReporterCollection', () => {
  it('should initialize with the collection column', () => {
    const schema = [
      {name: 'a', requestColumn: 'test', collection: true} as SchemaItem,
      {name: 'b', requestColumn: 'test', collection: true} as SchemaItem,
    ];
    const crc = new ConnectorReporterCollection(schema, schema);

    expect(crc.column).toEqual('test');
  });

  it('should error when multiple collections requested', () => {
    const schema = [
      {name: 'a', requestColumn: 'test1', collection: true} as SchemaItem,
      {name: 'b', requestColumn: 'test2', collection: true} as SchemaItem,
    ];
    const crc = () => new ConnectorReporterCollection(schema, schema);

    expect(crc).toThrow('Can only have one unique collection per request');
  });

  it('should error when additional metrics requested', () => {
    const schema = [
      {name: 'a', requestColumn: 'test', collection: true} as SchemaItem,
      {name: 'b', semantics: {conceptType: 'METRIC'}} as SchemaItem,
    ];
    const collectionSchema = schema.filter(s => s.collection);
    const crc = () => new ConnectorReporterCollection(collectionSchema, schema);

    expect(crc).toThrow('Can only have dimensions in a request with a collection, not metrics');
  });

  it('should not error when additional dimensions requested', () => {
    const schema = [
      {name: 'a', requestColumn: 'test', collection: true} as SchemaItem,
      {name: 'b', semantics: {conceptType: 'DIMENSION'}} as SchemaItem,
    ];
    const collectionSchema = schema.filter(s => s.collection);
    const crc = new ConnectorReporterCollection(collectionSchema, schema);

    expect(crc.column).toEqual('test');
  });
});
