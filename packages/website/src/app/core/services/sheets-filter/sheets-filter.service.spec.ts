import {TestBed} from '@angular/core/testing';

import {SheetsFilterService} from './sheets-filter.service';

describe('SheetsFilterService', () => {
  let service: SheetsFilterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SheetsFilterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
