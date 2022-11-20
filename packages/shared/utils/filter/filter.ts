import {ReportFilter, ReportFilterConditionEdit, ReportFilterConditionGroup} from '../../types/filter/filter';
import {v4 as uuid} from 'uuid';

export class FilterUtils {
  static getFiltersSimplified(filters: any): ReportFilter {
    // Simplify filter conditions
    let filtersSimple: any = Object.assign({}, filters);

    if (filters.conditionGroups) {
      // New filter format
      filtersSimple.conditionGroups = [];

      if (filters.conditionGroups) {
        filters.conditionGroups.forEach((g: any) => {
          const group = Object.assign({}, g);
          delete group.groupId;
          group.conditions = g.conditionsEditing.map((c: any) => {
            return {
              field: c.field.name,
              operator: c.operator,
              value: c.value,
              type: c.field.type,
            };
          });

          delete group.conditionsEditing;
          filtersSimple.conditionGroups.push(group);
        });
      }
    } else if (filters.conditions) {
      // Legacy filter
      filtersSimple.conditions = filters.conditions.map((f: any) => {
        return {
          field: f.field.name,
          operator: f.operator,
          value: f.value,
          type: f.field.type,
        };
      });
    }

    return filtersSimple;
  }

  static migrateFilter(filters: any): ReportFilter {
    // Convert legacy filter to new filter format
    const filterNew: ReportFilter = {
      conditionGroups: [],
    } as ReportFilter;

    if (filters.behaviorAndOr === 'and' && filters.conditions.length > 0) {
      // Create a single condition group containing all of the legacy conditions
      const conditionsNew: ReportFilterConditionEdit[] = [];

      filters.conditions.forEach((c: any) => {
        conditionsNew.push({
          conditionId: uuid(),
          field: c.field,
          operator: c.operator,
          value: c.value,
        } as ReportFilterConditionEdit);
      });

      filterNew.conditionGroups.push({
        groupId: uuid(),
        includeExclude: filters.behaviorIncludeExclude,
        conditionsEditing: conditionsNew,
      } as ReportFilterConditionGroup);
    } else if (filters.behaviorAndOr === 'or') {
      // Create multiple condition groups, one for each of the legacy conditions
      filters.conditions.forEach((c: any) => {
        const conditionNew = {
          conditionId: uuid(),
          field: c.field,
          operator: c.operator,
          value: c.value,
        } as ReportFilterConditionEdit;

        filterNew.conditionGroups.push({
          groupId: uuid(),
          includeExclude: filters.behaviorIncludeExclude,
          conditionsEditing: [conditionNew],
        } as ReportFilterConditionGroup);
      });
    }

    return filterNew;
  }
}
