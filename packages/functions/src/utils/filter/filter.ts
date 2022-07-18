import {toShortISO} from '../../../../shared/utils/date/date';

export function applyFilters(data: any[], filters: any, isDimensions: boolean): any[] {
  // Filter data on dimensions or metrics
  const filterPass = isDimensions ? 'dimensions' : 'metrics';
  const filterTypesMetric = ['NUMBER', 'CURRENCY', 'PERCENT'];
  const conditions = filters.conditions.filter(
    (c: any) =>
      (isDimensions && filterTypesMetric.indexOf(c.type) === -1) ||
      (!isDimensions && filterTypesMetric.indexOf(c.type) > -1)
  );
  if (conditions.length == 0) {
    return data;
  }

  // Prepare filter conditions
  for (const condition of conditions) {
    if (typeof condition.value === 'string' && condition.value.match(/^\d{4}-\d{2}-\d{2}/)) {
      condition.value = new Date(condition.value as string);
    }
  }

  // Filter the data
  // console.log('Filters: Pass = ' + filterPass + ', before:', data.slice(0,20));
  // console.log('Filters: Conditions to apply:', conditions);
  const behavior = filters.behaviorAndOr === 'or' ? 'some' : 'every';
  const isInclude = filters.behaviorIncludeExclude === 'include';
  let regex;

  const newData = data.filter(row => {
    const doesPassFilters = conditions[behavior]((condition: any) => {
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

    return isInclude ? doesPassFilters : !doesPassFilters;
  });

  console.log('Filters: Pass = ' + filterPass + ', remaining rows = ', newData.length, 'out of', data.length);
  //console.log('Filters: Pass = ' + filterPass + ', after:', newData);

  return newData;
}
