import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {expect} from 'expect';
import {BillingInvoicesComponent} from './billing-invoices.component';

describe('BillingInvoicesComponent', () => {
  let component: BillingInvoicesComponent;
  let fixture: ComponentFixture<BillingInvoicesComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [BillingInvoicesComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BillingInvoicesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
