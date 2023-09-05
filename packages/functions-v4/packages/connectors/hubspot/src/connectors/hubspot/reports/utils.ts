export function collectCustomProperties(datum: any, customProperties: Set<string>) {
  const custom: any = {};
  Object.keys(datum).forEach(key => {
    if (customProperties.has(key)) {
      if (datum[key]) {
        // do not insert null's to the custom string
        custom[key] = datum[key];
      }
      delete datum[key];
    }
  });

  return JSON.stringify(custom);
}
