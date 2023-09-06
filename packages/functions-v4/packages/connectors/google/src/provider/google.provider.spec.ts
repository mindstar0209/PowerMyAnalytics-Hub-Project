import {GoogleProvider} from './google.provider';

describe('Google Provider', () => {
  let provider: GoogleProvider;

  beforeEach(() => {
    provider = new GoogleProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
