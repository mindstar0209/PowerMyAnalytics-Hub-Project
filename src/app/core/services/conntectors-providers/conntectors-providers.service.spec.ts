import { TestBed } from '@angular/core/testing';

import { ConnectorsProvidersService } from './connectors-providers.service';

describe('ConnectorsProvidersService', () => {
  let service: ConnectorsProvidersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConnectorsProvidersService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
