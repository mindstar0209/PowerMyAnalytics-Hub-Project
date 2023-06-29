import {tableIndexes, indexExists} from '@pma-functions/shared/src/indexes/indexes';
import {expect} from 'expect';
import {aggregatorsConnectors} from './aggregators.scheduler';

describe('AggregatorsScheduler', () => {
  it('should have table indexes', async () => {
    for (const connector of Object.values(aggregatorsConnectors)) {
      const table = `aggregators_${connector.type}`;
      const fields = [connector.dateColumn];
      const indexSets = await tableIndexes(table);

      const isIndexExists = indexExists(table, fields, indexSets);
      expect(isIndexExists).toBeTruthy();
    }
  });
});
