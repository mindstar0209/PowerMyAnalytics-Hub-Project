import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ImportsTableComponent } from './imports-table.component';

describe('ImportsTableComponent', () => {
  let component: ImportsTableComponent;
  let fixture: ComponentFixture<ImportsTableComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ImportsTableComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ImportsTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
