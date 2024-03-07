import {TestBed} from '@angular/core/testing';

import {SheetsInitializationService} from './sheets-initialization.service';

describe('SheetsInitializationService', () => {
  let service: SheetsInitializationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SheetsInitializationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
