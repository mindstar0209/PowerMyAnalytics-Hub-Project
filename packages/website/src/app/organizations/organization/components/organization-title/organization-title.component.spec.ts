import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {OrganizationTitleComponent} from './organization-title.component';

describe('OrganizationNameComponent', () => {
  let component: OrganizationTitleComponent;
  let fixture: ComponentFixture<OrganizationTitleComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [OrganizationTitleComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OrganizationTitleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
