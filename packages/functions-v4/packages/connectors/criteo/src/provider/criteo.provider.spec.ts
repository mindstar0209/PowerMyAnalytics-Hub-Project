import {CriteoProvider} from './criteo.provider';

describe('Criteo Provider', () => {
  let provider: CriteoProvider;

  beforeEach(() => {
    provider = new CriteoProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
