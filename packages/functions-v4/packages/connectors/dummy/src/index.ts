import {DummyConnector} from './connector/dummy.connector';

module.exports = {
  dummy: new DummyConnector().exports(),
};
