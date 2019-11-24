import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthNavItemsComponent } from './auth-nav-items.component';

describe('AuthNavItemsComponent', () => {
  let component: AuthNavItemsComponent;
  let fixture: ComponentFixture<AuthNavItemsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AuthNavItemsComponent ]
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
