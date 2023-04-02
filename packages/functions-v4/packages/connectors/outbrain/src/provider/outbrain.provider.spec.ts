import {OutbrainProvider} from './outbrain.provider';

describe('Outbrain Provider', () => {
  let provider: OutbrainProvider;

  beforeEach(() => {
    provider = new OutbrainProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
