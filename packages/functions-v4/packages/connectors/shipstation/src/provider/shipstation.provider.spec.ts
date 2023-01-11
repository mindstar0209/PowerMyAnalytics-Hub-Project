import {ShipStationProvider} from './shipstation.provider';

describe('ShipStation Provider', () => {
  let provider: ShipStationProvider;

  beforeEach(() => {
    provider = new ShipStationProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
