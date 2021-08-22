import {Connector} from './connector';

export function testConnector(context: { connector: Connector }) {
  describe('Extended connector spec', () => {
    it('should create', () => {
      expect(context.connector).toBeTruthy();
    })

    it('Connector type should extend provider type before underscore', () => {
      const [providerType] = context.connector.type.split('_');
      expect(providerType).toEqual(context.connector.provider.type);
    });

    it('Connector type should not include more than one underscore', () => {
      const count = (context.connector.type.match(/_/g) || []).length;
      expect(count).toBeLessThanOrEqual(1);
    });
  });
}
