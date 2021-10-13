import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {OrganizationNameDialogComponent} from './organization-name-dialog.component';

describe('OrganizationNameDialogComponent', () => {
  let component: OrganizationNameDialogComponent;
  let fixture: ComponentFixture<OrganizationNameDialogComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [OrganizationNameDialogComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OrganizationNameDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
