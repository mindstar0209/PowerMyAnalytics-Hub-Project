import {ComponentFixture, TestBed} from '@angular/core/testing';
import {expect} from 'chai';

import {UsageHistoryChartComponent} from './usage-history-chart.component';

describe('UsageHistoryChartComponent', () => {
  let component: UsageHistoryChartComponent;
  let fixture: ComponentFixture<UsageHistoryChartComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [UsageHistoryChartComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(UsageHistoryChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
