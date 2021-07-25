import {Connector} from './connector';

class PreDummyConnector extends Connector {
  type = 'mock';
  provider = {} as any;
  config = null as any;
  dataStudioConfig = {} as any;
}

describe('Connector', () => {
  describe('init', () => {

    it('connector should copy provider metadata when not specified', () => {
      class DummyConnector extends PreDummyConnector {
        provider = {metadata: {color: 1}} as any;

        constructor() {
          super();
          this.init();
        }
      }

      const connector = new DummyConnector();
      expect(connector.metadata).toEqual(connector.provider.metadata);
    });

    it('connector should copy provider color when not specified', () => {
      class DummyConnector extends PreDummyConnector {
        provider = {metadata: {color: 1, extra: null}} as any;
        metadata = {} as any;

        constructor() {
          super();
          this.init();
        }
      }

      const connector = new DummyConnector();
      expect(connector.metadata).toEqual({color: 1});
    });

    it('connector should have own metadata when specified', () => {
      class DummyConnector extends PreDummyConnector {
        provider = {metadata: {color: 1, extra: null}} as any;
        metadata = {color: 2} as any;

        constructor() {
          super();
          this.init();
        }
      }

      const connector = new DummyConnector();
      expect(connector.metadata).toEqual({color: 2});
    });
  });
});
