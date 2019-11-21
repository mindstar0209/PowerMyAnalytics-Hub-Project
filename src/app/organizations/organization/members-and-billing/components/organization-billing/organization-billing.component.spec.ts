import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { OrganizationBillingComponent } from './organization-billing.component';

describe('OrganizationBillingComponent', () => {
  let component: OrganizationBillingComponent;
  let fixture: ComponentFixture<OrganizationBillingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ OrganizationBillingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OrganizationBillingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
