import {Injectable} from '@angular/core';

function intersection(setA, setB) {
  const intersectionSet = new Set();
  for (const elem of setB) {
    if (setA.has(elem)) {
      intersectionSet.add(elem);
    }
  }
  return intersectionSet;
}

function union(setA, setB) {
  const unionSet = new Set(setA);
  for (const elem of setB) {
    unionSet.add(elem);
  }
  return unionSet;
}

@Injectable({
  providedIn: 'root'
})
export class FieldsService {

  constructor() {
  }

  getAvailableFields(fieldsAll: any[], fieldsSelected: any[]): any[] {
    // Given the set of all fields and the set of fields already selected, return the set of unselected fields available for selection
    // The available fields are those which share tables/joins with the fields already selected, enforcing the rules for "collections"
    const isDebug = false;

    if (isDebug) {
      console.log('Fields all:', fieldsAll);
      console.log('Fields selected:', fieldsSelected);
    }

    if (fieldsSelected.length === 0) {
      return fieldsAll;
    }

    // First get intersection of tables/joins for all selected fields
    let tables = new Set();
    let isCollection = false;
    let isCollectionPrefix = '';

    fieldsSelected.forEach(field => {
      if (field.tables) {
        let tablesJoins = new Set(field.tables);

        if (field.join) {
          tablesJoins = union(tablesJoins, new Set(field.join));
        }

        if (tables.size === 0) {
          tables = tablesJoins; // First field with tables
        } else {
          tables = intersection(tables, tablesJoins);
        }
      }
    });

    if (isDebug) {
      console.log('Tables intersection for selected fields:', tables);
    }

    // Handle collections, capturing collection-prefix for first selected "collection" field
    for (const field of fieldsSelected) {
      if (field.collection) {
        isCollection = true;
        isCollectionPrefix = field.name.replace('_key_formula', '').replace('_key', '').replace('_value', '');
        break;
      }
    }

    if (isDebug) {
      console.log('Tables collection:', isCollection, isCollectionPrefix);
    }

    // Now get unselected fields which are compatible with the selected fields
    const fieldsSelectedNames = new Set(fieldsSelected.map(f => f.name));
    
    return fieldsAll.filter(f => {
      // Handle collections:
      // When a user has selected a "collection" field, require that other METRICS share the collection prefix, and require that other DIMENSIONS
      // which are also collections share the collection prefix. Other DIMENSIONS whch are not collections are can still be included.
      if (!fieldsSelectedNames.has(f.name) && isCollection) {
        let isExclude = false;

        if (f.semantics.conceptType === 'METRIC' && f.name.indexOf(isCollectionPrefix) === -1) {
          isExclude = true;
        }

        if (f.semantics.conceptType === 'DIMENSION' && f.collection && f.name.indexOf(isCollectionPrefix) === -1) {
          isExclude = true;
        }

        if (isExclude) {
          if (isDebug) {
            console.log('Field excluded, it did not match collection prefix:', isCollectionPrefix, f);
          }
          return false;
        }
      }

      // Handle field not already selected
      if (!fieldsSelectedNames.has(f.name)) {
        // Include field if it has no tables
        if (!f.tables) {
          return true;
        }

        let tablesJoins = new Set(f.tables);
        if (f.join) {
          tablesJoins = union(tablesJoins, f.join);
        }

        // Include field if it has tables and it has at least ONE of the tables/joins from other selected fields
        for (const t of tablesJoins) {
          if (tables.has(t)) {
            if (isDebug) {
              // console.log('Field included:', f.name, f, tablesJoins);
            }
            return true;
          }
        }
      }

      if (isDebug) {
        console.log('Field excluded, it was already selected or it did not share tables/joins:', f, tables);
      }

      return false;
    });
  }
}
