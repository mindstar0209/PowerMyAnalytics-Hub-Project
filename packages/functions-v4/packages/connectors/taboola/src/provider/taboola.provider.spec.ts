import {TaboolaProvider} from './taboola.provider';

describe('Taboola Provider', () => {
  let provider: TaboolaProvider;

  beforeEach(() => {
    provider = new TaboolaProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
