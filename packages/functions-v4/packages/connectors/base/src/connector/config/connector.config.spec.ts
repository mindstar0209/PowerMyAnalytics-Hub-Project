import {ConnectorConfig} from './connector.config';
import {ConfigItem, ConfigItemOptions} from '@pma/shared/types/connector';
import * as httpErrors from 'http-errors';

describe('ConnectorConfig', () => {
  describe('get', () => {
    it('should not include currency in the config by default', async () => {
      class MockConnectorConfig extends ConnectorConfig {}

      const connectorConfig = new MockConnectorConfig();
      const config = await connectorConfig.get(null as any);

      expect(config.length).toBe(0);
    });

    it('should include currency in the config', async () => {
      class MockConnectorConfig extends ConnectorConfig {
        isCurrencySupported = true;
      }

      const connectorConfig = new MockConnectorConfig();
      const config = await connectorConfig.get(null as any);

      expect(config.length).toBe(1);
      expect(config[0].name).toBe('currency');
    });

    for (const selectType of ['SELECT_SINGLE', 'SELECT_MULTIPLE']) {
      it(`should ${selectType} options be sorted`, async () => {
        class MockConnectorConfig extends ConnectorConfig {
          async config(): Promise<ConfigItem[]> {
            return [
              {
                type: selectType as any,
                name: 'test',
                displayName: 'Test',
                options: [
                  {label: 'b', value: 'b'},
                  {label: 'c', value: 'c'},
                  {label: 'a', value: 'a'},
                ],
              },
            ];
          }
        }

        const connectorConfig = new MockConnectorConfig();
        const config = await connectorConfig.get(null as any);

        expect(config.length).toBe(1);
        const options = (config[0].options as ConfigItemOptions).map(o => o.label);
        expect(options).toEqual(['a', 'b', 'c']);
      });
    }

    it('should not add allowOverride to info config', async () => {
      class MockConnectorConfig extends ConnectorConfig {
        async config(): Promise<ConfigItem[]> {
          return [
            {
              type: 'INFO_LIST',
              name: 'test',
              displayName: 'Test',
            },
          ];
        }
      }

      const connectorConfig = new MockConnectorConfig();
      const config = await connectorConfig.get(null as any);

      expect(config.length).toBe(1);
      expect(config[0].parameterControl).toBeUndefined();
    });

    it('should add allowOverride to non-info config', async () => {
      class MockConnectorConfig extends ConnectorConfig {
        async config(): Promise<ConfigItem[]> {
          return [
            {
              type: 'SELECT_SINGLE',
              name: 'test',
              displayName: 'Test',
              options: [],
            },
          ];
        }
      }

      const connectorConfig = new MockConnectorConfig();
      const config = await connectorConfig.get(null as any);

      expect(config.length).toBe(1);
      expect(config[0].parameterControl).toEqual({allowOverride: true});
    });
  });

  describe('parse', () => {
    it('should parse config with no main keys', () => {
      class MockConnectorConfig extends ConnectorConfig {}

      const connectorConfig = new MockConnectorConfig();
      const originalConfig = {a: '1,2,3', b: '1'};
      const config = connectorConfig.parse(originalConfig);

      expect(config).toEqual(originalConfig);
    });

    it('should parse config with a main key', () => {
      class MockConnectorConfig extends ConnectorConfig {
        mainKeys = ['a'];
      }

      const connectorConfig = new MockConnectorConfig();
      const originalConfig = {a: '1,2,3', b: '1'};
      const config = connectorConfig.parse(originalConfig);

      expect(config).toEqual({a: new Set(['1', '2', '3']), b: '1'});
    });

    it('should parse config with a main key not given', () => {
      class MockConnectorConfig extends ConnectorConfig {
        mainKeys = ['a', 'b'];
      }

      const connectorConfig = new MockConnectorConfig();
      const config = connectorConfig.parse({a: '1'});

      expect(config).toEqual({a: new Set(['1']), b: new Set([''])});
    });

    it('should throw InvalidConfigRequestError if no main key given', () => {
      class MockConnectorConfig extends ConnectorConfig {
        mainKeys = ['a'];
      }

      const connectorConfig = new MockConnectorConfig();
      const config = () => connectorConfig.parse({b: '1'});

      expect(config).toThrowError(httpErrors.BadRequest);
    });
  });
});
