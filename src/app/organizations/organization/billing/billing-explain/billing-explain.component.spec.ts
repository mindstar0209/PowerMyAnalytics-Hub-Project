import {async, ComponentFixture, TestBed} from '@angular/core/testing';

import {BillingExplainComponent} from './billing-explain.component';

describe('BillingExplainComponent', () => {
  let component: BillingExplainComponent;
  let fixture: ComponentFixture<BillingExplainComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [BillingExplainComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BillingExplainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
