import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {BackfillMenuComponent} from './backfill-menu.component';

describe('BackfillMenuComponent', () => {
  let component: BackfillMenuComponent;
  let fixture: ComponentFixture<BackfillMenuComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [BackfillMenuComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BackfillMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
