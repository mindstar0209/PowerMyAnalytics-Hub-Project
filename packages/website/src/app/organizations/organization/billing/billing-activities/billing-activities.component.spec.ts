import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {BillingActivitiesComponent} from './billing-activities.component';

describe('BillingActivitiesComponent', () => {
  let component: BillingActivitiesComponent;
  let fixture: ComponentFixture<BillingActivitiesComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [BillingActivitiesComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BillingActivitiesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
