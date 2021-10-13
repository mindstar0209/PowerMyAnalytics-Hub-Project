import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {DowntimeStatusComponent} from './downtime-status.component';

describe('DowntimeStatusComponent', () => {
  let component: DowntimeStatusComponent;
  let fixture: ComponentFixture<DowntimeStatusComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [DowntimeStatusComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DowntimeStatusComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
