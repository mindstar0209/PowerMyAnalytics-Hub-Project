import {cloneDeep} from 'lodash';
import {toShortISO} from '@pma/shared/utils/date/date';
import {ReportFilter, ReportFilterCondition, ReportFilterLegacy} from '@pma/shared/types/filter/filter';

const fieldTypesMetric = ['NUMBER', 'CURRENCY', 'PERCENT'];

export function doFiltersExist(filters: any) {
  if (!filters) {
    return false;
  }

  if ('conditions' in filters && filters.conditions.length > 0) {
    return true;
  }

  if ('conditionGroups' in filters && filters.conditionGroups.length > 0) {
    return true;
  }

  return false;
}

export function applyFilters(data: any[], filters: any, isDimensions: boolean): any[] {
  // Filter data on dimensions or metrics
  const filterPass = isDimensions ? 'dimensions' : 'metrics';
  // console.log('Filters: Pass = ' + filterPass + ', before:', data.slice(0, 10));

  let newData = data;
  if (filters.conditionGroups) {
    newData = applyFiltersNew(data, filters as ReportFilter, isDimensions);
  } else if (filters.conditions) {
    newData = applyFiltersLegacy(data, filters as ReportFilterLegacy, isDimensions);
  }

  console.log('Filters: Pass = ' + filterPass + ', remaining rows = ', newData.length, 'out of', data.length);
  // console.log('Filters: Pass = ' + filterPass + ', after:', newData.slice(0, 10));

  return newData;
}

function applyFiltersLegacy(data: any[], filters: ReportFilterLegacy, isDimensions: boolean): any[] {
  // Legacy filters allow for EITHER inclusion or exclusion conditions
  if (!filters.conditions) {
    return data;
  }

  // Prepare filter conditions, retaining only conditions for the current filtering pass (dimensions or metrics)
  const conditions = filters.conditions.filter(
    (c: any) =>
      (isDimensions && fieldTypesMetric.indexOf(c.type) === -1) ||
      (!isDimensions && fieldTypesMetric.indexOf(c.type) > -1)
  );
  prepareConditionValues(conditions);

  // Return original data if there are no filters to apply
  if (conditions.length == 0) {
    return data;
  }

  // Filter the data
  const isInclude = filters.behaviorIncludeExclude === 'include';

  return data.filter(row => {
    const doesPassFilters = dataPassesFilters(row, conditions, filters.behaviorAndOr);
    return isInclude ? doesPassFilters : !doesPassFilters;
  });
}

function applyFiltersNew(data: any[], filters: ReportFilter, isDimensions: boolean): any[] {
  // New filters allow for BOTH inclusion and exclusion conditions
  if (!filters.conditionGroups) {
    return data;
  }

  // Prepare filter conditions, retaining only conditions for the current filtering pass (dimensions or metrics)
  const filtersClone = cloneDeep(filters);

  filtersClone.conditionGroups.forEach(g => {
    console.log('Filter group: ', g.conditions);
    g.conditions = g.conditions.filter(
      (c: any) =>
        (isDimensions && fieldTypesMetric.indexOf(c.type) === -1) ||
        (!isDimensions && fieldTypesMetric.indexOf(c.type) > -1)
    );
    prepareConditionValues(g.conditions as ReportFilterCondition[]);
  });

  // Return original data if there are no filters to apply
  const groupsWithConditions = filtersClone.conditionGroups.filter(g => g.conditions.length > 0);
  if (groupsWithConditions.length === 0) {
    return data;
  }

  // Filter the data
  return data.filter(row => {
    // First apply include filters. Data that matches the conditions for ANY include group is included.
    const doGroupsPassIncludeFilters = filtersClone.conditionGroups
      .filter(group => group.includeExclude === 'include' && group.conditions.length > 0)
      .map(group => dataPassesFilters(row, group.conditions as ReportFilterCondition[], 'and'));

    if (doGroupsPassIncludeFilters.length > 0 && doGroupsPassIncludeFilters.find(f => f === true) === undefined) {
      // Row is not included because it did not match any include group
      return false;
    }

    // Second apply exclude filters. Data that matches the conditions for ANY exclude group is excluded.
    const doGroupsPassExcludeFilters = filtersClone.conditionGroups
      .filter(group => group.includeExclude === 'exclude' && group.conditions.length > 0)
      .map(group => dataPassesFilters(row, group.conditions as ReportFilterCondition[], 'and'));

    if (doGroupsPassExcludeFilters.length > 0 && doGroupsPassExcludeFilters.find(f => f === true) !== undefined) {
      // Row is excluded because it matched any exclude group
      return false;
    }

    return true;
  });
}

function dataPassesFilters(row: any, conditions: ReportFilterCondition[], operator: 'and' | 'or' = 'and'): boolean {
  let regex;
  const behavior = operator === 'or' ? 'some' : 'every';

  return conditions[behavior]((condition: any) => {
    // Skip condition if the field is missing from the data or if the field value is null
    if (!(condition.field in row) || row[condition.field] == null) {
      return false;
    }

    // Convert date value from string
    let rowConditionValue = row[condition.field];
    if (condition.value instanceof Date && typeof rowConditionValue === 'string') {
      rowConditionValue = new Date(rowConditionValue);
    }

    // Skip condition if the data types don't match (excluding array type)
    if (typeof rowConditionValue !== typeof condition.value && !Array.isArray(condition.value)) {
      return false;
    }

    // Test the condition
    switch (condition.operator) {
      // Text comparison operators
      case 'equal':
        return (rowConditionValue as string).toLowerCase() === condition.value.toLowerCase();

      case 'startsWith':
        return (rowConditionValue as string).toLowerCase().startsWith(condition.value.toLowerCase());

      case 'contains':
        return (rowConditionValue as string).toLowerCase().includes(condition.value.toLowerCase());

      case 'isWhiteSpace':
        regex = new RegExp('^\\s*$');
        return (rowConditionValue as string).match(regex);

      case 'regexMatch':
        regex = new RegExp(condition.value as string, 'i');
        return (rowConditionValue as string).match(regex);

      case 'regexMatchSensitive':
        regex = new RegExp(condition.value as string);
        return (rowConditionValue as string).match(regex);

      case 'in':
        return Array.isArray(condition.value) && condition.value.indexOf(rowConditionValue) > -1;

      // Numeric or date comparison operators
      case '=':
        if (condition.value instanceof Date) {
          return toShortISO(rowConditionValue) === toShortISO(condition.value);
        }
        return rowConditionValue === condition.value;

      case '>':
        return rowConditionValue > condition.value;

      case '>=':
        return rowConditionValue >= condition.value;

      case '<':
        return rowConditionValue < condition.value;

      case '<=':
        return rowConditionValue <= condition.value;

      default:
        return true;
    }
  });
}

function prepareConditionValues(conditions: ReportFilterCondition[]) {
  for (const condition of conditions) {
    // Use dates for comparison
    if (typeof condition.value === 'string' && condition.value.match(/^\d{4}-\d{2}-\d{2}/)) {
      condition.value = new Date(condition.value as string);
    }
  }
}
