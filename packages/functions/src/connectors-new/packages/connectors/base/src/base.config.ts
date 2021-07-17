import {ProviderAccountDocument} from '../../../../../connectors/base/account.document';
import {ConfigItem} from '../../../../../../../shared/types/connector';
import {currencies} from '../../utils/currencies/currencies';
import {Dictionary} from '../../../../../../../shared/interfaces/dictionary.interface';
import {BadRequestError} from '../../../../../utils/errors/errors';

const currencyConfigItem: ConfigItem = {
  type: 'SELECT_SINGLE',
  name: 'currency',
  displayName: 'Currency',
  helpText: 'Select the currency symbol that you want to show in the report. If not found and Data Studio support it, please inform us. Be aware, this is not a conversion.',
  options: Object.keys(currencies).map(key => ({
    label: `${key || 'USD'} - ${currencies[key].name} (${currencies[key].symbol})`,
    value: key
  })),
  parameterControl: {allowOverride: true},
  integrations: {
    ga: false
  }
};

export class InvalidConfigRequestError extends BadRequestError {
  constructor(message?: string) {
    super(`You must select a valid config when connecting to the data-source ${message ? ' - ' + message : ''}`);
  }
}

export abstract class ConnectorConfig {
  readonly mainKeys: string[] = []; // What are the main fields in the config. Will match queries by this key
  readonly isCurrencySupported: boolean = false; // Can edit the currency symbol during config?

  constructor(protected connector: Connector) {
  }

  async config(account: ProviderAccountDocument): Promise<ConfigItem[]> {
    // By default, there is no config per account
    return [];
  }

  datesConfig(): ConfigItem[] {
    const config = [];

    // Add date selectors if supported
    for (const report of this.connector.reports) {
      if (report.dateColumns.length > 0) {
        config.push({
          type: 'SELECT_SINGLE',
          name: `date_${report.type}`,
          displayName: `${report.title} Date`,
          helpText: `What date to go by when reporting ${report.title}`,
          integrations: {ga: false},
          options: report.dateColumns.map((field, i) => ({label: field, value: i == 0 ? '' : field})),
          parameterControl: {allowOverride: true}
        });
      }
    }

    return config;
  }

  async get(account: ProviderAccountDocument): Promise<ConfigItem[]> {
    const config: ConfigItem[] = await this.config(account);

    // Sort config items lexicographically
    for (const item of config) {
      if (item.type === 'SELECT_SINGLE' || item.type === 'SELECT_MULTIPLE') {
        const options = item.options || [];
        options.sort((a, b) => a.label.toLowerCase() > b.label.toLowerCase() ? 1 : -1);
      }
    }

    // Allow parameter override in report
    for (const item of config) {
      if (item.type !== 'INFO_LIST' && item.type !== 'INFO' && !item.parameterControl) {
        item.parameterControl = {allowOverride: true};
      }
    }

    // Add currency selector if supported
    if (this.isCurrencySupported) {
      config.push(currencyConfigItem);
    }

    return config.concat(this.datesConfig());
  }

  parse(obj: Dictionary) {
    const config: Dictionary = {...obj};

    if (this.mainKeys.length > 0) {
      // If none of the main keys is truthy, can't do anything
      if (this.mainKeys.every(k => !config[k])) {
        throw new InvalidConfigRequestError(`Missing a main key, "${this.mainKeys.join(', ')}" available`);
      }

      // Convert main keys to sets
      for (const k of this.mainKeys) {
        config[k] = new Set((config[k] || '').toString().split(','));
      }
    }

    return config;
  }
}
