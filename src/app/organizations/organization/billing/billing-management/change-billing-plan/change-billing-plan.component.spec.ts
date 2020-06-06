import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ChangeBillingPlanComponent } from './change-billing-plan.component';

describe('ChangeBillingPlanComponent', () => {
  let component: ChangeBillingPlanComponent;
  let fixture: ComponentFixture<ChangeBillingPlanComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ChangeBillingPlanComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ChangeBillingPlanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
