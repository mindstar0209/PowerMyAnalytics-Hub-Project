import * as httpErrors from 'http-errors';
import {ConfigItem, ConfigItemOptions} from '@pma/shared/types/connector';
import {currencies} from '@pma/shared/utils/currencies/currencies';
import {ProviderAccountDocument} from '../../account.document';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

const currencyConfigItem: ConfigItem = {
  type: 'SELECT_SINGLE',
  name: 'currency',
  displayName: 'Currency',
  helpText:
    'Select the currency symbol that you want to show in the report. If not found and Data Studio support it, please inform us. Be aware, this is not a conversion.',
  options: Object.keys(currencies).map(key => ({
    label: `${key || 'USD'} - ${currencies[key].name} (${currencies[key].symbol})`,
    value: key,
  })),
  parameterControl: {allowOverride: false},
  integrations: {ga: false},
};

export class InvalidConfigRequestError extends httpErrors.BadRequest {
  constructor(message: string) {
    super(`You must select a valid config when connecting to the data-source - ${message}`);
  }
}

export abstract class ConnectorConfig<T extends ProviderAccountDocument = ProviderAccountDocument> {
  readonly mainKeys: string[] = []; // What are the main fields in the config. Will match queries by these keys.
  readonly isCurrencySupported: boolean = false; // Can edit the currency symbol during config?

  async config(account: T, live = false): Promise<ConfigItem[]> {
    return []; // By default, there is no config per account
  }

  async get(account: T, live = false): Promise<ConfigItem[]> {
    const config: ConfigItem[] = await this.config(account, live);

    // Sort config items lexicographically
    for (const item of config) {
      if (item.type === 'SELECT_SINGLE' || item.type === 'SELECT_MULTIPLE') {
        const options = item.options as ConfigItemOptions;
        options.sort((a, b) => (a.label.toLowerCase() > b.label.toLowerCase() ? 1 : -1));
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

    return config;
  }

  // Receives config as an object. Arrays as comma separated items
  parse(obj: Dictionary<string>): Dictionary {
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

  getName(account: T, config: any, extended = true) {
    if (this.mainKeys.length === 0) {
      return null; // Must be null for connectors with no sub-accounts
    }

    return 'UNKNOWN' as string;
  }
}
