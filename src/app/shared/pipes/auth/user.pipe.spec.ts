import { UserPipe } from './user.pipe';

describe('AuthPipe', () => {
  it('create an instance', () => {
    const pipe = new UserPipe();
    expect(pipe).toBeTruthy();
  });
});
