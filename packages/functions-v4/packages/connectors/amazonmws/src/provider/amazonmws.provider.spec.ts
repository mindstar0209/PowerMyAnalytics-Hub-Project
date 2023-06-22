import {AmazonMwsProvider} from './amazonmws.provider';

describe('AmazonMws Provider', () => {
  let provider: AmazonMwsProvider;

  beforeEach(() => {
    provider = new AmazonMwsProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
