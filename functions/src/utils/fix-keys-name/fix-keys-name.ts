export function fixKeysName(data: { [key: string]: any }) { // fix key name to valid one - allowed . or _
  const fixed: any = {};

  Object.keys(data).forEach(key => {
    const validKey = key
      .replace(/\+/g, '_')
      .replace(/-/g, '_')
      .replace(/  /g, ' ')
      .replace(/\. /g, '.')
      .replace(/ /g, '_')
      .replace(/__/g, '.')
      .replace(/\?/g, '')
      .replace(/_\(/g, '_')
      .replace(/\(/g, '_')
      .replace(/\)/g, '')
      .replace(/#/g, '');

    const value = data[key];

    // if value is an object - recursive call
    if (value && !Array.isArray(value) && !(value instanceof Date) && typeof value === 'object') {
      fixed[validKey] = fixKeysName(value);
    } else {
      fixed[validKey] = value;
    }
  });

  return fixed;
}


