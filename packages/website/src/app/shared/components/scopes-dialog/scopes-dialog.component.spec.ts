import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {ScopesDialogComponent} from './scopes-dialog.component';

describe('ScopesDialogComponent', () => {
  let component: ScopesDialogComponent;
  let fixture: ComponentFixture<ScopesDialogComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ScopesDialogComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ScopesDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
