import {AmazonMwsAPIClient} from './amazonmws.api';
import {AmazonMwsAccount} from '../amazonmws.account';

describe('AmazonMws API', () => {
  const account = {} as AmazonMwsAccount;

  let client: AmazonMwsAPIClient;
  beforeEach(() => {
    client = new AmazonMwsAPIClient(account);
  });

  // TODO: test API methods
});
