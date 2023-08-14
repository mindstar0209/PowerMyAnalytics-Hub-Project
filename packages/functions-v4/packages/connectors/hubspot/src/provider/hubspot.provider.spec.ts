import {HubspotProvider} from './hubspot.provider';

describe('Hubspot Provider', () => {
  let provider: HubspotProvider;

  beforeEach(() => {
    provider = new HubspotProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
