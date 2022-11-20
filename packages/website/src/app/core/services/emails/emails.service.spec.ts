import {TestBed} from '@angular/core/testing';

import {EmailsAdminService} from './emails.service';

describe('EmailsAdminService', () => {
  let service: EmailsAdminService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EmailsAdminService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
