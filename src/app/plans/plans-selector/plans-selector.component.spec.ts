import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PlansSelectorComponent } from './plans-selector.component';

describe('PlansSelectorComponent', () => {
  let component: PlansSelectorComponent;
  let fixture: ComponentFixture<PlansSelectorComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PlansSelectorComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PlansSelectorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
