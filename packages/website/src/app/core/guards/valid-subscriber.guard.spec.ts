import {inject, TestBed} from '@angular/core/testing';

import {ValidSubscriberGuard} from './valid-subscriber.guard';

describe('ValidSubscriberGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ValidSubscriberGuard],
    });
  });

  it('should ...', inject([ValidSubscriberGuard], (guard: ValidSubscriberGuard) => {
    expect(guard).toBeTruthy();
  }));
});
