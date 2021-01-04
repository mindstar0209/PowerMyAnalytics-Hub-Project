import {ConnectorPipe} from '@shared/pipes/connector/connector.pipe';

describe('ConnectorsPipe', () => {
  it('create an instance', () => {
    const pipe = new ConnectorPipe();
    expect(pipe).toBeTruthy();
  });
});
