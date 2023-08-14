import {HubspotAPIClient} from './hubspot.api';
import {HubspotAccount} from '../hubspot.account';

describe('Hubspot API', () => {
  const account = {} as HubspotAccount;

  let client: HubspotAPIClient;
  beforeEach(() => {
    client = new HubspotAPIClient(account);
  });

  // TODO: test API methods
});
