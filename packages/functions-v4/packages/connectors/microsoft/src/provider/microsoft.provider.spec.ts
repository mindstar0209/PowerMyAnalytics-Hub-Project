import {MicrosoftProvider} from './microsoft.provider';

describe('Microsoft Provider', () => {
  let provider: MicrosoftProvider;

  beforeEach(() => {
    provider = new MicrosoftProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
