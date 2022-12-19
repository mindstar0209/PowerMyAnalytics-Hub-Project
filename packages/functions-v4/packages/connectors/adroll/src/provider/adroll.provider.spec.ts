import {AdRollProvider} from './adroll.provider';

describe('AdRoll Provider', () => {
  let provider: AdRollProvider;

  beforeEach(() => {
    provider = new AdRollProvider();
  });

  it('should create', () => {
    expect(provider).toBeDefined();
  });
});
