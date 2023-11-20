import {AmazonProvider} from './amazon.provider';

describe('Amazon Provider', () => {
  let provider: AmazonProvider;

  beforeEach(() => {
    provider = new AmazonProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
