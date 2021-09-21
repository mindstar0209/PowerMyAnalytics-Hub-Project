import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {ProviderAccountAddedComponent} from './provider-account-added.component';

describe('ProviderAccountAddedComponent', () => {
  let component: ProviderAccountAddedComponent;
  let fixture: ComponentFixture<ProviderAccountAddedComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ProviderAccountAddedComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ProviderAccountAddedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
