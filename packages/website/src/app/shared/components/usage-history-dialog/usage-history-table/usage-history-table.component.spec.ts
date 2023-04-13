import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {UsageHistoryTableComponent} from '@shared/components/usage-history-dialog/usage-history-table/usage-history-table.component';
import {expect} from 'expect';
describe('LogsTableComponent', () => {
  let component: UsageHistoryTableComponent;
  let fixture: ComponentFixture<UsageHistoryTableComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [UsageHistoryTableComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(UsageHistoryTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
