import {TheTradeDeskProvider} from './thetradedesk.provider';

describe('TheTradeDesk Provider', () => {
  let provider: TheTradeDeskProvider;

  beforeEach(() => {
    provider = new TheTradeDeskProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
