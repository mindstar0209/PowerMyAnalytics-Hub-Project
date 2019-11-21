import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { MembersAndBillingComponent } from './members-and-billing.component';

describe('MembersAndBillingComponent', () => {
  let component: MembersAndBillingComponent;
  let fixture: ComponentFixture<MembersAndBillingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ MembersAndBillingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MembersAndBillingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
