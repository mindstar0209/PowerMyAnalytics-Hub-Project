import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {TemplateDialog} from './template-dialog.component';

describe('TemplateDialog', () => {
  let component: TemplateDialog;
  let fixture: ComponentFixture<TemplateDialog>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [TemplateDialog]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TemplateDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
