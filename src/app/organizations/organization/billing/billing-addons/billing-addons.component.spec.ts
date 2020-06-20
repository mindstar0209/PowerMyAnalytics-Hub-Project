import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { BillingAddonsComponent } from './billing-addons.component';

describe('BillingAddonsComponent', () => {
  let component: BillingAddonsComponent;
  let fixture: ComponentFixture<BillingAddonsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ BillingAddonsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BillingAddonsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
