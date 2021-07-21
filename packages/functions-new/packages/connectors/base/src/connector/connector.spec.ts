import {Connector} from './connector';

class PreMockConnector extends Connector {
  type = 'mock';
  provider = {} as any;
  config = null as any;
  dataStudioConfig = {} as any;
}

describe('Connector', () => {
  describe('init', () => {

    it('connector should copy provider metadata when not specified', () => {
      class MockConnector extends PreMockConnector {
        provider = {metadata: {color: 1}} as any;

        constructor() {
          super();
          this.init();
        }
      }

      const connector = new MockConnector();
      expect(connector.metadata).toEqual(connector.provider.metadata);
    });

    it('connector should copy provider color when not specified', () => {
      class MockConnector extends PreMockConnector {
        provider = {metadata: {color: 1, extra: null}} as any;
        metadata = {} as any;

        constructor() {
          super();
          this.init();
        }
      }

      const connector = new MockConnector();
      expect(connector.metadata).toEqual({color: 1});
    });

    it('connector should have own metadata when specified', () => {
      class MockConnector extends PreMockConnector {
        provider = {metadata: {color: 1, extra: null}} as any;
        metadata = {color: 2} as any;

        constructor() {
          super();
          this.init();
        }
      }

      const connector = new MockConnector();
      expect(connector.metadata).toEqual({color: 2});
    });
  });
});
