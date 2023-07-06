import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {sql} from '@pma-functions/core/src/services';

export async function tableIndexes(table: string): Promise<Set<any>[]> {
  const indexes = await sql.query(`SHOW INDEX FROM ${table}`);

  // grouping indexes
  const mapIndexes: Dictionary<Set<any>> = {};
  indexes.forEach((element: any) => {
    // if (element.Non_unique) {
    if (!(element.Key_name in mapIndexes)) {
      mapIndexes[element.Key_name] = new Set();
    }
    mapIndexes[element.Key_name].add(element.Column_name);
    // }
  });

  const indexSets = Object.keys(mapIndexes).map(key => mapIndexes[key]);

  return indexSets;
}

export function indexExists(table: string, fields: any[], indexSets: Set<any>[]) {
  const isIndexExists = indexSets.some((s: Set<any>) => {
    const union = new Set([...Array.from(s), ...fields].map(s => s.toLowerCase()));
    return union.size === s.size && union.size === fields.length;
  });

  if (!isIndexExists) {
    console.warn(`CREATE INDEX ${fields.join('__')} ON ${table}(${fields.join(',')}) USING BTREE;`);
  }

  return isIndexExists;
}
