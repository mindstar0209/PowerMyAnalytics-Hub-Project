import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {AuthNavItemsComponent} from './auth-nav-items.component';

describe('AuthNavItemsComponent', () => {
  let component: AuthNavItemsComponent;
  let fixture: ComponentFixture<AuthNavItemsComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [AuthNavItemsComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AuthNavItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
