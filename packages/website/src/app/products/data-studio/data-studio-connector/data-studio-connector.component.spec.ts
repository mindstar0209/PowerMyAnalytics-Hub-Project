import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {DataStudioConnectorComponent} from './data-studio-connector.component';

describe('DataStudioConnectorComponent', () => {
  let component: DataStudioConnectorComponent;
  let fixture: ComponentFixture<DataStudioConnectorComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [DataStudioConnectorComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DataStudioConnectorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
