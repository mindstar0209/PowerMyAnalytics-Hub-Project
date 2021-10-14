import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {StaticNavItemsComponent} from './static-nav-items.component';

describe('StaticNavItemsComponent', () => {
  let component: StaticNavItemsComponent;
  let fixture: ComponentFixture<StaticNavItemsComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [StaticNavItemsComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(StaticNavItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
