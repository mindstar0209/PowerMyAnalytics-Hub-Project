import {tableIndexes, indexExists} from '@pma-functions/shared/src/indexes/indexes';
import {expect} from 'expect';
import {aggregatorsConnectors} from './aggregators.scheduler';

describe('AggregatorsScheduler', () => {
  it('should have table indexes', async () => {
    for (const connector of Object.values(aggregatorsConnectors)) {
      const table = `aggregators_${connector.type}`;
      const indexSets = await tableIndexes(table);

      const indexesFields = [['date'], ['account_id', 'main_account_id', 'organization_id', 'date']];
      for (const fields of indexesFields) {
        const exists = indexExists(table, fields, indexSets);
        expect(exists).toBeTruthy();

        if (exists) {
          // date should be last in the index
          const indexArray = Array.from(exists);
          const dIndex = indexArray.indexOf('date');

          if (dIndex !== -1) {
            expect(dIndex).toEqual(indexArray.length - 1);
          }
        }
      }
    }
  });
});
