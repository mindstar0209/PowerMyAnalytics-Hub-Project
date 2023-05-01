import {DummyData} from './data';
import {SchemaItem} from '@pma/shared/types/connector';

describe('Dummy Data', () => {
  describe('mertic', () => {
    it('metric should return 0 without mean', () => {
      const data = new DummyData();
      expect(data.metric(undefined)).toEqual(0);
    });

    it('metric should return consistent value according to equal seed', () => {
      const data = new DummyData();
      const mean = 100;

      data.seed(1, 'test');
      const value = data.metric(mean);

      data.seed(1, 'test');
      expect(data.metric(mean)).toEqual(value);
    });

    it('metric should return different values according to different row seed', () => {
      const data = new DummyData();
      const mean = 100;

      data.seed(1, 'test');
      const value = data.metric(mean);

      data.seed(2, 'test');
      expect(data.metric(mean)).not.toEqual(value);
    });

    it('metric should return different values according to different column seed', () => {
      const data = new DummyData();
      const mean = 100;

      data.seed(1, 'test1');
      const value = data.metric(mean);

      data.seed(1, 'test2');
      expect(data.metric(mean)).not.toEqual(value);
    });

    it('metric should return specific value given specific seed', () => {
      const data = new DummyData();
      const mean = 100;

      data.seed(1, '1');
      expect(data.metric(mean)).toEqual(115);

      data.seed(2, '2');
      expect(data.metric(mean)).toEqual(90);
    });

    it('metric should be rounded if flagged', () => {
      const data = new DummyData();

      data.seed(1, '1');
      const res = data.metric(100, true);
      expect(Number.isInteger(res)).toBeTruthy();
    });

    it('metric should not be rounded if not flagged', () => {
      const data = new DummyData();

      data.seed(1, '1');

      const res = data.metric(100, false);
      expect(Number.isInteger(res)).toBeFalsy();
    });

    it('metric should return consistent value according to default magnitude value', () => {
      const data = new DummyData(1);
      const mean = 100;

      const value = data.metric(mean);
      expect(data.metric(mean)).toEqual(value);
      expect(Math.floor(value / mean)).toEqual(1);
    });

    it('metric should return consistent value according to the magnitude value', () => {
      const magnitude = 200;
      const data = new DummyData(1, magnitude);
      const mean = 100;

      const value = data.metric(mean);
      expect(data.metric(mean)).toEqual(value);
      expect(Math.floor(value / mean)).toEqual(magnitude / 100);
    });
  });

  describe('dimension', () => {
    it('dimension should return "lorem ipsum" without type', () => {
      const data = new DummyData();
      expect(data.dimension()).toEqual('autem quibusdam hic');
    });

    it('dimension should return consistent value according to equal seed', () => {
      const data = new DummyData();
      const type = 'finance.accountName';

      data.seed(1, 'test');
      const value = data.dimension(type);

      data.seed(1, 'test');
      expect(data.dimension(type)).toEqual(value);
    });

    it('dimension should return different values according to different row seed', () => {
      const data = new DummyData();
      const type = 'finance.accountName';

      data.seed(1, 'test');
      const value = data.dimension(type);

      data.seed(2, 'test');
      expect(data.dimension(type)).not.toEqual(value);
    });

    it('should return default values for PMA fields #3232', () => {
      const schema = [{name: 'Subscription'}, {name: 'Trial'}, {name: 'Payment'}] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1, 100);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 5);

      expect(data1[0]['Subscription']).toEqual('111111111');
      expect(data1[0]['Trial']).toEqual('Active');
      expect(data1[0]['Payment']).toEqual('https://www.powermyanalytics.com/');
    });

    it('should return connector logo value for dataSourceLogo field #3695', () => {
      const schema = [{name: 'dataSourceLogo'}] as SchemaItem[];
      const day = new Date('1970-01-01');
      const dataSourceLogo = `https://hub.powermyanalytics.com/assets/images/providers/dataSourceLogo.png`;

      const dummyData1 = new DummyData(1, 100, dataSourceLogo);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 5);

      expect(data1[0]['dataSourceLogo']).toEqual(dataSourceLogo);
    });

    it('should return dates in appropriate format', () => {
      const schema = [
        {
          name: 'v1',
          dataType: 'STRING',
          semantics: {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH', semanticGroup: 'DATETIME'},
        },
        {
          name: 'v2',
          dataType: 'STRING',
          semantics: {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY', semanticGroup: 'DATETIME'},
        },
        {
          name: 'v3',
          dataType: 'STRING',
          semantics: {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY_HOUR', semanticGroup: 'DATETIME'},
        },
      ] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 5);

      expect(data1[0]['v1']).toMatch(/^\d{6}$/);
      expect(data1[0]['v2']).toMatch(/^\d{8}$/);
      expect(data1[0]['v3']).toMatch(/^\d{10}$/);
    });

    it('should return fixed value for ID field', () => {
      const schema = [{name: 'list_id', dataType: 'STRING'}] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 5);

      expect(data1[0]['list_id']).toEqual('1127197496');
    });

    it('should return a custom Faker value', () => {
      const schema = [
        {name: 'id', dataType: 'STRING', faker: {class: 'CUSTOM', customCsv: '123,124,125'}},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 5);

      expect(data1[0]['id']).toEqual('123');
    });

    it('should use all custom Faker values #3601', () => {
      const customCsv = ['123', '124', '125'];
      const schema = [
        {name: 'id', dataType: 'STRING', faker: {class: 'CUSTOM', customCsv: customCsv.join(',')}},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 10);

      const uniqueIds = new Set(data1.map(obj => obj.id));

      expect(uniqueIds.size).toEqual(customCsv.length);
      expect(customCsv.every(datum => uniqueIds.has(datum))).toBeTruthy();
    });
  });

  describe('data', () => {
    it('should return 0 metric if no mean', () => {
      const dummyData = new DummyData();
      const schema = [{name: 'test', dataType: 'NUMBER', semantics: {conceptType: 'METRIC'}}] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 1);
      expect(data.length).toEqual(1);
      expect(data[0].test).toEqual(0);
    });

    it('should return "Lorem Ipsum" dimension if no type', () => {
      const dummyData = new DummyData();
      const schema = [{name: 'test', dataType: 'STRING'}] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 1);
      expect(data.length).toEqual(1);
      expect(data[0].test).toEqual('accusantium quod consequatur');
    });

    it('should return data for 10 days', () => {
      const dummyData = new DummyData();
      const schema = [
        {
          name: 'test',
          semantics: {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY', semanticGroup: 'DATETIME'},
        },
      ] as SchemaItem[];
      const data = dummyData.data(schema, {start: new Date('1970-01-01'), end: new Date('1970-01-10')});
      const days = new Set();
      for (const datum of data) {
        days.add(datum.test);
      }
      expect(days.size).toEqual(10);
    });

    it('should return 100 rows for 1 day', () => {
      const dummyData = new DummyData();
      const schema = [] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 100);
      expect(data.length).toEqual(100);
    });

    it('should return a specific metric for seed', () => {
      const dummyData = new DummyData();
      const schema = [
        {name: 'test', dataType: 'NUMBER', semantics: {conceptType: 'METRIC'}, dummy: {mean: 100}},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 1);
      expect(data.length).toEqual(1);
      expect(data[0].test).toEqual(97);
    });

    it('should not round a metric if flagged false', () => {
      const dummyData = new DummyData();
      const schema = [
        {name: 'test', dataType: 'NUMBER', semantics: {conceptType: 'METRIC'}, dummy: {mean: 100, round: false}},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 1);
      expect(data.length).toEqual(1);
      expect(data[0].test).toEqual(96.94079360881005);
    });

    it('should return a specific dimension for seed', () => {
      const dummyData = new DummyData();
      const schema = [{name: 'test', dataType: 'STRING', faker: {class: 'animal', subclass: 'dog'}}] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 1);
      expect(data.length).toEqual(1);
      expect(data[0].test).toEqual('American Bulldog');
    });

    it('should return different metric values for every row and column', () => {
      const dummyData = new DummyData();
      const schema = [
        {name: 'v1', dataType: 'NUMBER', dummy: {mean: 100, round: false}},
        {name: 'v2', dataType: 'NUMBER', dummy: {mean: 100, round: false}},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 2);
      const values = new Set();
      for (const row of data) {
        for (const value of Object.values(row)) {
          values.add(value);
        }
      }
      expect(values.size).toEqual(4);
    });

    it('should return different dimension values for every row and column', () => {
      const dummyData = new DummyData();
      const schema = [
        {name: 'v1', dataType: 'STRING'},
        {name: 'v2', dataType: 'STRING'},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');
      const data = dummyData.data(schema, {start: day, end: day}, 2);
      const values = new Set();
      for (const row of data) {
        for (const value of Object.values(row)) {
          values.add(value);
        }
      }
      expect(values.size).toEqual(4);
    });

    it('should return different data according to initial seed', () => {
      const schema = [
        {name: 'v1', dataType: 'STRING'},
        {name: 'v2', dataType: 'NUMBER', dummy: {mean: 100}},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 5);

      const dummyData2 = new DummyData(2);
      const data2 = dummyData2.data(schema, {start: day, end: day}, 5);

      expect(data1).not.toEqual(data2);
    });

    it('should return different images across the data - #3249', () => {
      const schema = [
        {
          name: 'image',
          faker: {
            class: 'image',
            subclass: 'imageUrl',
          },
        },
      ] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 5);

      const images = data1.map(d => d.image);
      const uniqueImages = new Set(images);
      expect(uniqueImages.size).toEqual(images.length);
    });

    it('should return a string Faker value for dataType number #3614', () => {
      const schema = [
        {name: 'orderId', dataType: 'STRING', faker: {class: 'datatype', subclass: 'number'}},
      ] as SchemaItem[];
      const day = new Date('1970-01-01');

      const dummyData1 = new DummyData(1);
      const data1 = dummyData1.data(schema, {start: day, end: day}, 1);

      expect(typeof data1[0].orderId).toEqual('string');
    });
  });
});
