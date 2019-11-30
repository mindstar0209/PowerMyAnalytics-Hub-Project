import {ConnectorsPipe} from '@shared/pipes/connectors/connectors.pipe';

describe('ConnectorsPipe', () => {
  it('create an instance', () => {
    const pipe = new ConnectorsPipe();
    expect(pipe).toBeTruthy();
  });
});
