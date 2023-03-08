import {OutbrainAPIClient} from './outbrain.api';
import {OutbrainAccount} from '../outbrain.account';

describe('Outbrain API', () => {
  const account = {} as OutbrainAccount;

  let client: OutbrainAPIClient;
  beforeEach(() => {
    client = new OutbrainAPIClient(account);
  });

  // TODO: test API methods
});
