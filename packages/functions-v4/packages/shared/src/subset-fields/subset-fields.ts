export function subsetFields(
  allowedFields: string[],
  requestedFields?: string[],
  requiredFields: string[] = []
): string[] {
  if (!requestedFields || (Array.isArray(requestedFields) && requestedFields.length === 0)) {
    return [...allowedFields];
  }

  const requiredFieldsSet = new Set(requiredFields);

  const requestedFieldsPrefixSet = new Set();
  requestedFields.forEach(f => {
    const split = f.split('_');
    while (split.length !== 0) {
      requestedFieldsPrefixSet.add(split.join('_'));
      split.pop();
    }
  });

  return allowedFields.filter(f => requestedFieldsPrefixSet.has(f) || requiredFieldsSet.has(f));
}
