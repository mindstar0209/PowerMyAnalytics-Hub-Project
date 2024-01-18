import {QuoraProvider} from './quora.provider';

describe('Quora Provider', () => {
  let provider: QuoraProvider;

  beforeEach(() => {
    provider = new QuoraProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
