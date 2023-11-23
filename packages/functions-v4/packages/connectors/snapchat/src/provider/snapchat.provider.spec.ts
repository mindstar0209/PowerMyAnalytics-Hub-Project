import {SnapchatProvider} from './snapchat.provider';

describe('Snapchat Provider', () => {
  let provider: SnapchatProvider;

  beforeEach(() => {
    provider = new SnapchatProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
