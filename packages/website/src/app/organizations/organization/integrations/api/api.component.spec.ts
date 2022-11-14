import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {ApiComponent} from './api.component';
import {NgxsTestModule} from '@ngxs/store/internals/testing/helpers/ngxs-test.module';

describe('ApiComponent', () => {
  let component: ApiComponent;
  let fixture: ComponentFixture<ApiComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [NgxsTestModule],
      declarations: [ApiComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ApiComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
