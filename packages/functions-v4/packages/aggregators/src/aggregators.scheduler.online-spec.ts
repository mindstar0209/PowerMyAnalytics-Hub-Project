import {tableIndexes, indexExists} from '@pma-functions/shared/src/indexes/indexes';
import {expect} from 'expect';
import {aggregatorsConnectors} from './aggregators.scheduler';

describe('AggregatorsScheduler', () => {
  describe.each(Object.values(aggregatorsConnectors))('Aggregator %j', connector => {
    const table = `aggregators_${connector.type}`;

    describe('indexes', () => {
      let indexSets: Set<any>[];
      beforeAll(async () => {
        indexSets = await tableIndexes(table);
      });

      const indexesFields: string[][] = [['date'], ['account_id', 'main_account_id', 'organization_id', 'date']];
      describe.each(indexesFields)('Index for %#', (...fields) => {
        let exists: any;
        beforeAll(() => {
          exists = indexExists(table, fields, indexSets);
        });

        it(`should have index`, () => {
          expect(exists).toBeTruthy();
        });

        it(`should have date last in the index`, () => {
          const indexArray = Array.from(exists);
          const dIndex = indexArray.indexOf('date');
          expect(dIndex).toEqual(indexArray.length - 1);
        });
      });
    });
  });
});
