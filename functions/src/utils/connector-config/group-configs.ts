export interface ConfigItem {
  type: string,
  name: string,
  displayName: string,
  helpText: string,
  options?: { label: string, value: string }[],
  integrations?: { [key: string]: boolean }
  parameterControl?: { allowOverride: boolean }
}


export function groupConfigs(configs: ConfigItem[][]) {
  const newConfig = [];
  for (const i in configs[0]) {
    const configItem = configs[0][i];
    switch (configs[0][i].type) {
      case 'SELECT_SINGLE':
        const options = configs.map(c => c[i].options || []).reduce((a, b) => a.concat(b), []);
        const optionsSet = new Set(options.map(o => JSON.stringify(o)));
        const uniqueOptions = Array.from(optionsSet).map(o => JSON.parse(o))
          .sort((a, b) => a.label.toLowerCase() > b.label.toLowerCase() ? 1 : -1);
        configItem.options = uniqueOptions.map(({label, value}) => ({label, value: String(value)}));
        break;
    }
    configItem.parameterControl = {allowOverride: true};
    newConfig.push(configItem)
  }
  return newConfig
}
