import {AmazonMWSProvider} from './amazonmws.provider';

describe('AmazonMWS Provider', () => {
  let provider: AmazonMWSProvider;

  beforeEach(() => {
    provider = new AmazonMWSProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
