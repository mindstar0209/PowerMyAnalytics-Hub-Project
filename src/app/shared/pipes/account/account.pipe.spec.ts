import {AccountPipe} from './organization.pipe';

describe('OrganizationPipe', () => {
  it('create an instance', () => {
    const pipe = new AccountPipe();
    expect(pipe).toBeTruthy();
  });
});
