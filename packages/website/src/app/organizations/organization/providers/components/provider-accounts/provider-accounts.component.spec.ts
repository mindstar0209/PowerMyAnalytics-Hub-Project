import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {ProviderAccountsComponent} from './provider-accounts.component';

describe('ProviderAccountsComponent', () => {
  let component: ProviderAccountsComponent;
  let fixture: ComponentFixture<ProviderAccountsComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ProviderAccountsComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ProviderAccountsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
