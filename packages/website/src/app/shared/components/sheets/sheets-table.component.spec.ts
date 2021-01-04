import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {SheetsTableComponent} from './sheets-table.component';

describe('ImportsTableComponent', () => {
  let component: SheetsTableComponent;
  let fixture: ComponentFixture<SheetsTableComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [SheetsTableComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SheetsTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
