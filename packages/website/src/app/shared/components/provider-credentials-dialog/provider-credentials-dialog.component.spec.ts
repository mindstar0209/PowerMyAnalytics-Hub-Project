import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {ProviderCredentialsDialogComponent} from './provider-credentials-dialog.component';

describe('ProviderCredentialsDialogComponent', () => {
  let component: ProviderCredentialsDialogComponent;
  let fixture: ComponentFixture<ProviderCredentialsDialogComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ProviderCredentialsDialogComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ProviderCredentialsDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
