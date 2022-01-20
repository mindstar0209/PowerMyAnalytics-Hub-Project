import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {ExportConfigurationsComponent} from './export-configurations.component';

describe('ExportConfigurationsComponent', () => {
  let component: ExportConfigurationsComponent;
  let fixture: ComponentFixture<ExportConfigurationsComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ExportConfigurationsComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExportConfigurationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
