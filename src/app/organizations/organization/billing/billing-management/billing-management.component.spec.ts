import {async, ComponentFixture, TestBed} from '@angular/core/testing';

import {BillingManagementComponent} from './billing.component';

describe('BillingComponent', () => {
  let component: BillingManagementComponent;
  let fixture: ComponentFixture<BillingManagementComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [BillingManagementComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BillingManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
