import {ComponentFixture, TestBed} from '@angular/core/testing';
import {expect} from 'expect';
import {UsageHistoryDialogComponent} from './usage-history-dialog.component';

describe('UsageHistoryDialogComponent', () => {
  let component: UsageHistoryDialogComponent;
  let fixture: ComponentFixture<UsageHistoryDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [UsageHistoryDialogComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(UsageHistoryDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
