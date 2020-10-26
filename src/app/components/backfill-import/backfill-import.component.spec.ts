import {async, ComponentFixture, TestBed} from '@angular/core/testing';

import {BackfillImportComponent} from './backfill-import.component';

describe('BackfillImportComponent', () => {
  let component: BackfillImportComponent;
  let fixture: ComponentFixture<BackfillImportComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [BackfillImportComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BackfillImportComponent);
    component = fixture.componentInstance;BackfillImportComponent
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
