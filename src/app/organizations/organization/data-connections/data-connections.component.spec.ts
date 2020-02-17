import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DataConnectionsComponent } from './data-connections.component';

describe('DataConnectionsComponent', () => {
  let component: DataConnectionsComponent;
  let fixture: ComponentFixture<DataConnectionsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DataConnectionsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DataConnectionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
