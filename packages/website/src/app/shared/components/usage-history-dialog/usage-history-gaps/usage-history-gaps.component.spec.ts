import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {UsageHistoryGapsComponent} from '@shared/components/usage-history-dialog/usage-history-gaps/usage-history-gaps.component';
import {expect} from 'expect';

describe('LogsTableComponent', () => {
  let component: UsageHistoryGapsComponent;
  let fixture: ComponentFixture<UsageHistoryGapsComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [UsageHistoryGapsComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(UsageHistoryGapsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
