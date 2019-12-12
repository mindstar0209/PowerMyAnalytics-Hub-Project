import {LogsPipe} from '@shared/pipes/logs/logs.pipe';

describe('LogsPipe', () => {
  it('create an instance', () => {
    const pipe = new LogsPipe();
    expect(pipe).toBeTruthy();
  });
});
