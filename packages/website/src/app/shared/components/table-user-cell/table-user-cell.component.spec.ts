import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {TableUserCellComponent} from './table-user-cell.component';

describe('TableUserCellComponent', () => {
  let component: TableUserCellComponent;
  let fixture: ComponentFixture<TableUserCellComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [TableUserCellComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TableUserCellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
