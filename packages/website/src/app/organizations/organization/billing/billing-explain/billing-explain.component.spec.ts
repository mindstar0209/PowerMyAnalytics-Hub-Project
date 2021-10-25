import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {BillingExplainComponent} from './billing-explain.component';

describe('BillingExplainComponent', () => {
  let component: BillingExplainComponent;
  let fixture: ComponentFixture<BillingExplainComponent>;

  beforeEach(waitForAsync(() => {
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
