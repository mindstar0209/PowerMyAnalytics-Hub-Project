import {ComponentFixture, TestBed} from '@angular/core/testing';

import {RemoveAccountButtonComponent} from './remove-account-button.component';

describe('RemoveAccountButtonComponent', () => {
  let component: RemoveAccountButtonComponent;
  let fixture: ComponentFixture<RemoveAccountButtonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [RemoveAccountButtonComponent],
    });
    fixture = TestBed.createComponent(RemoveAccountButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
