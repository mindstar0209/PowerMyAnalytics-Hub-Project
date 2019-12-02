import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { OrganizationProviderCardComponent } from './organization-provider-card.component';

describe('OrganizationProviderCardComponent', () => {
  let component: OrganizationProviderCardComponent;
  let fixture: ComponentFixture<OrganizationProviderCardComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ OrganizationProviderCardComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OrganizationProviderCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
