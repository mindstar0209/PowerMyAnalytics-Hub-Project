import {ShipStationAPIClient} from './shipstation.api';
import {ShipStationAccount} from '../shipstation.account';

describe('ShipStation API', () => {
  const account = {} as ShipStationAccount;

  let client: ShipStationAPIClient;
  beforeEach(() => {
    client = new ShipStationAPIClient(account);
  });

  // TODO: test API methods
});
