import {async, ComponentFixture, TestBed} from '@angular/core/testing';

import {BillingPlansSelectorComponent} from './billing-plans-selector.component';

describe('BillingExplainComponent', () => {
  let component: BillingPlansSelectorComponent;
  let fixture: ComponentFixture<BillingPlansSelectorComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [BillingPlansSelectorComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BillingPlansSelectorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
