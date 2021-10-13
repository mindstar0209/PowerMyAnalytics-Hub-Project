import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {HubSheetsComponent} from './hub.component';

describe('HubSheetsComponent', () => {
  let component: HubSheetsComponent;
  let fixture: ComponentFixture<HubSheetsComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [HubSheetsComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HubSheetsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
