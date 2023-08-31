import {AmazonMWSProvider} from './amazonMWSProvider';

describe('AmazonMWS Provider', () => {
  let provider: AmazonMWSProvider;

  beforeEach(() => {
    provider = new AmazonMWSProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
